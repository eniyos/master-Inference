import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { GpuComparator } from "@/components/simulators/gpu-comparator";
import { MemoryHierarchy } from "@/components/simulators/memory-hierarchy";
import { defineTerm } from "@/lib/glossary";

export const HARDWARE_SECTIONS: Record<string, () => React.ReactNode> = {
  "gpu-architecture": () => (
    <>
      <p>
        Reading a GPU spec sheet properly requires understanding a fundamental
        asymmetry inside modern accelerators: silicon can execute math orders of
        magnitude faster than it can ferry weights and activations from off-chip
        memory. Compute ceiling (TFLOP/s) tells you prefill speed; memory
        bandwidth (TB/s) and capacity (GB) decide decode speed and max batch
        concurrency.
      </p>
      <section>
        <h2
          id="compute"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.1.1 Compute
        </h2>
        <p>
          Datacenter GPUs replicate compute across over a hundred{" "}
          <Term definition={defineTerm("Streaming Multiprocessor (SM)")}>
            Streaming Multiprocessors (SMs)
          </Term>{" "}
          (for example 132 SMs on an H100 SXM). Inside each SM sit two distinct
          arithmetic pipelines:
        </p>
        <ul>
          <li>
            <strong>CUDA cores:</strong> General scalar/vector ALUs executing
            activations, softmax exponentials, sampling logic, index arithmetic,
            and layout transforms.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("Tensor Core")}>Tensor Cores</Term>:
            </strong>{" "}
            Dedicated systolic matrix multiply-accumulate (MMA) engines executing
            entire <code>16×16</code> or <code>64×64</code> block products per
            clock—delivering 10×–30× higher FLOP/s than CUDA cores when operands
            align cleanly in supported lower precisions (<code>BF16</code>,{" "}
            <code>FP8</code>, or <code>FP4</code>).
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="memory-caches"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.1.2 Memory and caches
        </h2>
        <p>
          Every byte moved across{" "}
          <Term definition={defineTerm("High Bandwidth Memory (HBM)")}>
            HBM
          </Term>{" "}
          costs energy and time. Inside the chip, registers and per-SM{" "}
          <Term definition={defineTerm("Static Random-Access Memory (SRAM)")}>
            shared memory / L1 SRAM
          </Term>{" "}
          deliver dozens of terabytes per second of local bandwidth, backed by a
          shared L2 cache across SMs. Keeping tiles hot inside SRAM (as
          FlashAttention and fused kernels do) avoids hitting the HBM wall.
        </p>
        <MemoryHierarchy />
      </section>
    </>
  ),

  generations: () => (
    <>
      <p>
        Across GPU generations, NVIDIA has shifted capacity, HBM bandwidth,
        low-precision Tensor Core support, and chip-to-chip links in ways that
        directly alter inference economics. Compare concrete SKUs side by side
        below:
      </p>
      <GpuComparator />
      <section>
        <h2 id="hopper" className="scroll-mt-24 font-serif text-2xl font-medium">
          3.2.1 Hopper GPUs
        </h2>
        <p>
          <Term definition={defineTerm("Hopper (architecture)")}>Hopper</Term>{" "}
          introduced native FP8 Tensor Cores alongside the hardware Transformer
          Engine, Thread Block Clusters, and asynchronous TMA memory copies. The{" "}
          <strong>H100 SXM</strong> (80 GB HBM3, 3.35 TB/s, ~989 dense BF16
          TFLOP/s / ~1,979 FP8) remains a baseline workhorse. The{" "}
          <strong>H200</strong> pairs the exact same compute die with 141 GB of
          HBM3e at 4.8 TB/s (+43% memory bandwidth and +76% VRAM), directly
          accelerating decode throughput and enabling 70B FP16 or larger KV
          pools on fewer cards.
        </p>
      </section>
      <section>
        <h2 id="ada" className="scroll-mt-24 font-serif text-2xl font-medium">
          3.2.2 Ada Lovelace GPUs
        </h2>
        <p>
          <Term definition={defineTerm("Ada Lovelace (architecture)")}>
            Ada Lovelace
          </Term>{" "}
          PCIe cards (such as the 24 GB L4 and 48 GB L40S) omit HBM and NVLink
          in favor of GDDR6 and PCIe Gen4. The power-efficient L4 shines on small
          7B models, embeddings, Whisper ASR, and audio pipelines, whereas L40S
          targets diffusion image models and small multi-modal endpoints where
          FP8 FLOPs matter more than multi-card scale-out.
        </p>
      </section>
      <section>
        <h2
          id="blackwell"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.2.3 Blackwell GPUs
        </h2>
        <p>
          <Term definition={defineTerm("Blackwell (architecture)")}>
            Blackwell
          </Term>{" "}
          (B200 and rack-scale GB200 NVL72) joins dual dies over a 10 TB/s
          chip-to-chip bridge, upgrades VRAM to 192 GB HBM3e at 8 TB/s, adds
          hardware-accelerated{" "}
          <Term definition={defineTerm("NVFP4")}>NVFP4</Term> block-scaled
          tensor math (~9–10 PFLOP/s dense FP4), and expands fifth-generation
          NVLink to unite up to 72 GPUs into one low-latency memory fabric—ideal
          for wide expert parallelism on frontier MoEs.
        </p>
      </section>
      <section>
        <h2 id="rubin" className="scroll-mt-24 font-serif text-2xl font-medium">
          3.2.4 Rubin GPUs
        </h2>
        <p>
          Succeeding Blackwell on the datacenter roadmap, NVIDIA’s Rubin
          architecture transitions to HBM4 memory stacks, higher-throughput
          FP4/FP8 Tensor Cores, and higher-radix NVLink switches tailored for
          reasoning-heavy long-context models and trillion-parameter sparse
          architectures.
        </p>
      </section>
      <section>
        <h2
          id="grace-vera"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.2.5 Grace and Vera CPUs
        </h2>
        <p>
          In classic x86 servers, host DRAM communicates with GPUs across a
          narrow ~64 GB/s PCIe x16 Gen5 bus. Coherent{" "}
          <Term definition={defineTerm("NVLink")}>NVLink-C2C</Term> links inside
          Grace Hopper (GH200) and Grace / Vera Blackwell superchips wire host
          ARM CPU memory directly to the GPU at ~900 GB/s—turning host RAM into
          a fast secondary tier for cold KV prefix blocks and hot-swapped LoRA
          adapters.
        </p>
      </section>
    </>
  ),

  instances: () => (
    <>
      <p>
        Cloud providers rarely sell bare dies—they expose single PCIe cards,
        8-GPU NVSwitch SXM servers, or hardware-sliced GPU partitions. Selecting
        the right topology prevents paying for network headroom you cannot use
        or trapping large models behind slow links.
      </p>
      <section>
        <h2
          id="multi-gpu"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.3.1 Multi-GPU instances
        </h2>
        <p>
          Standard cloud 8× SXM nodes wire every GPU together via high-speed
          non-blocking NVSwitch links (900 GB/s bidirectional per H100/H200;
          1.8 TB/s on B200). Keep low-latency{" "}
          <BodyLink href="/chapters/techniques/parallelism">
            tensor parallelism
          </BodyLink>{" "}
          strictly inside an NVLink domain; across server boundaries, switch to
          InfiniBand / RoCEv2 for pipeline parallelism, wide expert
          parallelism, or KV transfer in disaggregated pools.
        </p>
      </section>
      <section>
        <h2 id="mig" className="scroll-mt-24 font-serif text-2xl font-medium">
          3.3.2 Multi-instance GPUs
        </h2>
        <p>
          <Term definition={defineTerm("Multi-Instance GPU (MIG)")}>
            Multi-Instance GPU (MIG)
          </Term>{" "}
          partitions one physical H100/B200 into up to seven hardware-isolated
          instances with dedicated SMs, L2 slices, and HBM controllers—allowing
          small embeddings, guardrails, or multi-tenant workloads to share a
          flagship GPU cleanly without cross-tenant interference.
        </p>
      </section>
    </>
  ),

  "other-accelerators": () => (
    <>
      <p>
        While CUDA remains the deepest ecosystem, production inference also runs
        meaningfully on alternative silicon:
      </p>
      <ul>
        <li>
          <strong>AMD Instinct (MI300X / MI325X / MI355X):</strong> Large
          192–288 GB HBM3/HBM3e pools and high memory bandwidth make AMD nodes
          competitive for fitting huge dense or MoE checkpoints on fewer cards,
          supported via ROCm backends in vLLM and SGLang.
        </li>
        <li>
          <strong>Google Cloud TPUs (v5e / Trillium / Ironwood):</strong>{" "}
          Systolic matrix accelerators connected directly over 2D/3D torus ICI
          interconnects inside large pods—bypassing host NIC bottlenecks for
          giant Gemini/open-model inference via JAX and vLLM-TPU.
        </li>
        <li>
          <strong>Specialized inference ASICs (Groq, Cerebras, AWS Inferentia):</strong>{" "}
          Architectures storing weights inside ultra-fast on-chip SRAM eliminate
          external HBM bandwidth limits entirely, pushing single-stream decode
          speeds to hundreds or thousands of tokens per second per user at the
          expense of multi-chip model capacity and narrower compiler support.
        </li>
      </ul>
      <p>
        Always benchmark alternative silicon on your exact architecture,
        quantization scheme, and serving engine before committing long-term
        reservations.
      </p>
    </>
  ),

  "local-inference": () => (
    <>
      <p>
        Running models locally on workstations or user devices trades datacenter
        batch throughput for zero per-token API spend, offline availability, and
        local privacy—with memory bandwidth and thermal throttling setting the
        ceiling.
      </p>
      <section>
        <h2
          id="desktop"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          3.5.1 Desktop inference
        </h2>
        <p>
          Discrete consumer GPUs (e.g., 24 GB–32 GB RTX cards) hit high speeds
          when quantized models fit inside VRAM, while Apple Silicon (M-series
          Pro / Max / Ultra) shares unified LPDDR5X pools (128–512 GB at
          150–800 GB/s) between CPU and GPU via MLX and <code>llama.cpp</code>
          —allowing large 70B+ Q4 checkpoints to run quietly at single-user
          conversational speeds.
        </p>
      </section>
      <section>
        <h2 id="mobile" className="scroll-mt-24 font-serif text-2xl font-medium">
          3.5.2 Mobile inference
        </h2>
        <p>
          Phones and edge devices constrain total RAM (6–16 GB shared with the
          OS) and sustained thermal power (~3–6 W). Mobile serving focuses on
          1B–4B quantized SLMs, whisper-tiny ASR, and embeddings running across
          mobile NPUs and Metal/Vulkan shaders via Core ML, ExecuTorch, and
          LiteRT.
        </p>
      </section>
    </>
  ),
};
