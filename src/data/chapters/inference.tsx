import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { AbstractionDial } from "@/components/simulators/abstraction-dial";
import { ScaleLadder } from "@/components/simulators/scale-ladder";
import { StackExplorer } from "@/components/simulators/stack-explorer";
import { TechniqueBill } from "@/components/simulators/technique-bill";
import { defineTerm } from "@/lib/glossary";

export const INFERENCE_SECTIONS: Record<string, () => React.ReactNode> = {
  "two-phases": () => (
    <>
      <p>
        Machine learning splits cleanly into two phases.{" "}
        <Term definition={defineTerm("Training")}>Training</Term> runs
        occasionally over large datasets to compress statistical patterns into a
        checkpoint of frozen weights.{" "}
        <Term definition={defineTerm("Inference")}>Inference</Term> executes on
        that checkpoint every single time a user sends a chat prompt, triggers an
        autocomplete suggestion, speaks to a voice agent, or renders an image.
      </p>
      <p>
        Training and inference optimize fundamentally different objectives, even
        when they run on identical datacenter GPUs:
      </p>
      <ul>
        <li>
          <strong>Objective function:</strong> Training maximizes aggregate
          tokens processed per dollar across weeks of synchronized cluster time.
          No human sits waiting for a single gradient step to finish in 40 ms.
          Inference optimizes per-request interactive latency and{" "}
          <Term definition={defineTerm("Goodput")}>goodput</Term> (useful output
          delivered inside your latency SLA) under spiky, unpredictable arrival
          patterns.
        </li>
        <li>
          <strong>Activation memory vs. KV state:</strong> Training stores
          activations and optimizer states for backward gradient updates across
          fixed microbatches. Inference runs forward-only passes, trades
          optimizer memory for dynamic{" "}
          <Term definition={defineTerm("KV cache")}>KV cache</Term> state across
          concurrent user sessions, and aggressively shrinks weights with{" "}
          <Term definition={defineTerm("Quantization")}>quantization</Term>.
        </li>
        <li>
          <strong>Hardware bottlenecks:</strong> Training feeds Tensor Cores
          dense, high-arithmetic-intensity matrices close to theoretical peak
          FLOP/s. Autoregressive inference splits every request into a
          compute-bound{" "}
          <Term definition={defineTerm("Prefill")}>prefill</Term> pass followed
          by a memory-bandwidth-bound{" "}
          <Term definition={defineTerm("Decode")}>decode</Term> loop that streams
          the entire weight checkpoint per generated token at small batch sizes.
        </li>
      </ul>
      <p>
        Because an inference cluster runs continuously for months or years after
        training ends, inference dominates lifetime compute expenditure. A 20%
        improvement in serving throughput or precision cuts ongoing operating
        cost directly on every query—while poorly engineered tail latency causes
        users to abandon the product long before capacity runs out.
      </p>
    </>
  ),

  "three-layers": () => (
    <>
      <p>
        Serving a generative model reliably in production requires coordinating
        three distinct layers of the engineering stack: the{" "}
        <Term definition={defineTerm("Runtime")}>runtime</Term> executing on a
        single GPU instance, the{" "}
        <Term definition={defineTerm("Infrastructure")}>infrastructure</Term>{" "}
        procuring, scaling, and routing across a fleet of machines, and the{" "}
        <Term definition={defineTerm("Tooling")}>tooling</Term> engineers use
        to package, deploy, observe, and iterate safely.
      </p>
      <StackExplorer />
      <section>
        <h3 className="font-serif text-xl font-medium">
          Layer 1: The runtime (one model, one instance)
        </h3>
        <p>
          The runtime sits directly above the silicon. It owns how model weights
          are loaded into VRAM, which CUDA kernels execute matrix
          multiplications and attention, what numeric precision (<code>BF16</code>,{" "}
          <code>FP8</code>, or <code>NVFP4</code>) is used per tensor, how the
          scheduler interleaves incoming prompts with active token streams via{" "}
          <Term definition={defineTerm("Continuous batching (in-flight)")}>
            continuous batching
          </Term>
          , and which prefix blocks remain pinned in the KV cache between turns.
        </p>
        <p>
          Engines such as <Term definition={defineTerm("vLLM")}>vLLM</Term>,{" "}
          <Term definition={defineTerm("SGLang")}>SGLang</Term>, and{" "}
          <Term definition={defineTerm("TensorRT-LLM")}>TensorRT-LLM</Term>{" "}
          live here. Skipping runtime optimization rarely breaks error-rate
          alerts—instead, your GPUs run tiny batch-size-1 decode loops at 5% MFU,
          forcing you to rent several times more hardware than your traffic
          actually requires.
        </p>
      </section>
      <section>
        <h3 className="font-serif text-xl font-medium">
          Layer 2: The infrastructure (across nodes, regions, and clouds)
        </h3>
        <p>
          Even the fastest single-node runtime fails under real user traffic if
          infrastructure cannot keep healthy replicas ahead of demand. The
          infrastructure layer owns container cold-start speed, queue-depth and
          SLO-based{" "}
          <Term definition={defineTerm("Autoscaling")}>autoscaling</Term>,
          cache-aware request routing across replicas, graceful GPU fault
          handling, and multi-region or multi-cloud GPU procurement.
        </p>
        <p>
          When traffic doubles in two minutes and provisioning a cold node takes
          four minutes of container pull plus checkpoint download, requests
          pile up in queues—turning a 15 ms per-token kernel into a 12-second
          timeout for waiting users.
        </p>
      </section>
      <section>
        <h3 className="font-serif text-xl font-medium">
          Layer 3: The tooling (the developer workflow)
        </h3>
        <p>
          Tooling bridges engineers and clusters: declarative deployment specs,
          pinned dependency manifests, automated canary validation, streaming
          client SDKs, and per-token observability (tracking P50/P99 TTFT, ITL,
          KV cache pressure, and cost per million tokens). Without tooling,
          every weight update becomes a fragile manual runbook bottlenecked on
          one specialist’s calendar.
        </p>
      </section>
      <p>
        All three layers are tightly coupled. Lower-layer runtime efficiency buys
        headroom; infrastructure multiplies that efficiency cleanly across demand;
        tooling lets your team ship improvements daily without downtime.
      </p>
    </>
  ),

  "runtime-techniques": () => (
    <>
      <p>
        Inside a single serving node, almost every major leap in modern LLM
        throughput and latency comes from combining six core runtime techniques:
        continuous{" "}
        <Term definition={defineTerm("Continuous batching (in-flight)")}>
          batching
        </Term>
        ,{" "}
        <Term definition={defineTerm("Prefix caching")}>prefix caching</Term>,{" "}
        <Term definition={defineTerm("Quantization (post-training)")}>
          quantization
        </Term>
        ,{" "}
        <Term definition={defineTerm("Speculative decoding")}>
          speculative decoding
        </Term>
        ,{" "}
        <Term definition={defineTerm("Tensor Parallelism (TP)")}>
          model parallelism
        </Term>
        , and{" "}
        <Term definition={defineTerm("Disaggregated serving")}>
          disaggregation
        </Term>
        .
      </p>
      <TechniqueBill />
      <p>
        The key insight shown in the interactive matrix above is that no
        optimization creates performance out of thin air. Every speedup spends at
        least one engineering currency:
      </p>
      <ul>
        <li>
          <strong>Complexity:</strong> Managing dynamic radix trees across
          distributed caches, orchestrating asymmetric prefill/decode pools over
          RDMA, or wiring draft-target rejection sampling raises debugging and
          deployment surface area.
        </li>
        <li>
          <strong>Latency vs. Throughput:</strong> Larger batches drive memory
          bandwidth amortization and cut cost per million tokens, yet push
          individual decode step times upward—eating into per-user responsiveness.
        </li>
        <li>
          <strong>VRAM vs. Quality vs. Extra Compute:</strong> Caching longer
          prefixes consumes precious HBM; aggressive 4-bit quantization trims HBM
          traffic at the risk of subtle reasoning or tool-call regressions; and
          speculative decoding spends spare FLOPs during memory-bound steps to
          verify candidate tokens in parallel.
        </li>
      </ul>
      <p>
        Great inference teams never enable every flag by default. They identify
        which metric is actually constraining their product—TTFT, inter-token
        streaming speed, VRAM fit, or gross margin—and spend only the currency
        they have in surplus.
      </p>
    </>
  ),

  "scale-changes-problem": () => (
    <>
      <p>
        One of the most expensive mistakes in inference engineering is solving a
        10,000-GPU problem when your product is serving 10 requests per minute—or
        trying to limp along on single-node scripts when traffic outgrows one
        datacenter rack. Bottlenecks transform completely at every order of
        magnitude in scale.
      </p>
      <ScaleLadder />
      <p>
        Notice how the dominant failure shifts as you climb each rung:
      </p>
      <ul>
        <li>
          <strong>Prototype & single-card scale:</strong> Model fit and basic
          endpoint ergonomics dominate. A single quantized engine handles all
          traffic with zero cross-node networking.
        </li>
        <li>
          <strong>Product growth (1–16 GPUs):</strong> Cold starts, burst
          concurrency, batching fairness (chunked prefill), and prefix cache hit
          rates determine whether tail users experience stalls when long prompts
          land mid-generation.
        </li>
        <li>
          <strong>Production fleet (dozens to hundreds of GPUs):</strong> Static
          GPU reservations burn money during overnight troughs unless you autoscale
          aggressively, route prefixes deterministically across replicas, and
          handle silent GPU ECC faults automatically.
        </li>
        <li>
          <strong>Frontier & hyperscale (thousands of GPUs):</strong> Multi-cloud
          GPU availability, cross-region failover, disaggregated prefill/decode
          pools over InfiniBand, and wide expert parallelism across dozens of
          nodes become first-class architectural priorities.
        </li>
      </ul>
      <p>
        Before introducing distributed KV transfer, custom kernels, or
        multi-cloud routers, verify which rung your traffic sits on right now.
      </p>
    </>
  ),

  abstraction: () => (
    <>
      <p>
        Owning the bottom of the inference stack gives maximum control—and
        maximum operational responsibility. Before provisioning GPU instances or
        compiling custom CUDA engines, choose the highest level of abstraction
        that clears your technical and economic constraints.
      </p>
      <AbstractionDial />
      <p>
        Most teams move down the abstraction ladder only when pushed by a
        concrete trigger:
      </p>
      <ul>
        <li>
          <strong>Hosted APIs (tokens per dollar):</strong> Zero ops, instant
          elasticity, and immediate access to frontier closed or open models.
          Stay here while traffic is bursty, exploratory, or modest.
        </li>
        <li>
          <strong>Managed serverless or dedicated endpoints:</strong> Deploy
          custom open-weight checkpoints, LoRA adapters, or specialized engines
          with predictable per-second GPU billing while delegating containers,
          drivers, and multi-cloud capacity to a platform.
        </li>
        <li>
          <strong>Self-managed Kubernetes + open engines (vLLM / SGLang):</strong>{" "}
          Justified once steady sustained volume, custom prefix routing, strict
          VPC compliance, or specialized hardware negotiations pay for dedicated
          infrastructure headcount.
        </li>
        <li>
          <strong>Custom kernels & hardware co-design:</strong> Worthwhile only at
          massive fleet spend where shaving 5% off a GEMM or KV transfer kernel
          saves millions per year.
        </li>
      </ul>
    </>
  ),

  map: () => (
    <>
      <p>
        The chapters that follow walk through the entire inference stack—first
        from product requirements down to math and silicon, then back up through
        kernels, serving runtimes, optimization techniques, non-text modalities,
        and production infrastructure:
      </p>
      <ul>
        <li>
          <BodyLink href="/chapters/prerequisites">1. Prerequisites</BodyLink> —
          deciding between shared APIs and dedicated GPUs, classifying online
          vs. offline workloads, choosing and distilling the right model size,
          and pinning down latency percentiles (TTFT, TPOT, TPS) before touching
          runtime code.
        </li>
        <li>
          <BodyLink href="/chapters/models">2. Models</BodyLink> — dissecting
          transformer forward passes, KV cache sizing formulas, mixture of
          experts, diffusion denoisers, and the roofline arithmetic intensity
          math that separates memory-bound decode from compute-bound prefill.
        </li>
        <li>
          <BodyLink href="/chapters/hardware">3. Hardware</BodyLink> — reading
          GPU spec sheets properly: SMs, Tensor Cores, SRAM vs. HBM bandwidth,
          Hopper / Ada / Blackwell / Rubin generations, NVLink / MIG topologies,
          and non-NVIDIA / local accelerators.
        </li>
        <li>
          <BodyLink href="/chapters/software">4. Software</BodyLink> — CUDA
          kernel dispatch and fusion, <code>torch.compile</code>, Safetensors vs.
          TensorRT, comparing vLLM, SGLang, and TensorRT-LLM, distributed
          orchestration with NVIDIA Dynamo, and load-testing without misleading
          benchmarks.
        </li>
        <li>
          <BodyLink href="/chapters/techniques">5. Techniques</BodyLink> —
          mastering precision formats (FP8, NVFP4), speculative decoding (draft
          models, Medusa, EAGLE, n-grams), prefix caching and cache-aware
          routing, tensor & expert parallelism, and prefill/decode
          disaggregation.
        </li>
        <li>
          <BodyLink href="/chapters/modalities">6. Modalities</BodyLink> —
          adapting inference pipelines for vision-language models, embeddings,
          streaming ASR and diarization, low-latency voice TTS agents, diffusion
          image generators, and multi-GPU video generation.
        </li>
        <li>
          <BodyLink href="/chapters/production">7. Production</BodyLink> — lean
          containers, cold-start elimination, SLO-driven autoscaling, multi-cloud
          GPU capacity management, canary deploys, unit cost math, and client
          streaming protocols.
        </li>
      </ul>
    </>
  ),
};
