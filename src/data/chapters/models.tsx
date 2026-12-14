import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { KvCacheCalculator } from "@/components/simulators/kv-cache-calculator";
import { Roofline } from "@/components/simulators/roofline";
import { SamplingExplorer } from "@/components/simulators/sampling-explorer";
import { defineTerm } from "@/lib/glossary";

export const MODELS_SECTIONS: Record<string, () => React.ReactNode> = {
  "neural-networks": () => (
    <>
      <p>
        Once training ends and gradients disappear, a neural network simplifies
        into a static directed graph of tensor operations. Nearly 100% of
        compute and memory bandwidth in production serving goes into large
        dense matrix multiplications interleaved with lightweight elementwise
        operations.
      </p>
      <section>
        <h2
          id="matmul"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.1.1 Linear layers and matmul
        </h2>
        <p>
          A linear projection multiplies an activation matrix{" "}
          <code>A ∈ ℝ^(M × K)</code> (where <code>M</code> is active tokens in
          the batch and <code>K</code> is hidden dimension) by a learned weight
          matrix <code>W ∈ ℝ^(K × N)</code> to emit outputs{" "}
          <code>Y ∈ ℝ^(M × N)</code>. Every step of Q/K/V projections, output
          projections, MLP up/gate/down blocks, and vocabulary logits is a{" "}
          <Term definition={defineTerm("Matrix multiplication (matmul)")}>
            matmul
          </Term>{" "}
          (implemented on GPUs via{" "}
          <Term definition={defineTerm("General matrix-matrix multiplication (GEMM)")}>
            GEMM
          </Term>{" "}
          kernels).
        </p>
        <p>
          Crucially, the compute work grows as <code>2 · M · K · N</code> FLOPs,
          while loading the weight matrix from GPU memory always costs{" "}
          <code>K · N · bytes</code> bytes regardless of <code>M</code>. When{" "}
          <code>M</code> is large (long prefill prompt or big batch), weight
          bytes are reused across hundreds of tokens and Tensor Cores roar near
          100% utilization. When <code>M = 1</code> (single-user decode), you
          transfer the entire weight matrix for one vector multiply—and memory
          bandwidth stalls the chip.
        </p>
      </section>
      <section>
        <h2
          id="activations"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.1.2 Activation functions
        </h2>
        <p>
          Without nonlinear{" "}
          <Term definition={defineTerm("Activation function")}>
            activation functions
          </Term>{" "}
          (such as SiLU in Llama’s SwiGLU MLP, or GELU in encoder/vision blocks)
          and normalizations (RMSNorm / LayerNorm), stacked linear layers would
          collapse mathematically into a single linear transform.
        </p>
        <p>
          Elementwise activations perform very few arithmetic ops per element,
          so launching them as standalone kernels wastes an extra round-trip of
          reading and writing full activation tensors across{" "}
          <Term definition={defineTerm("High-Bandwidth Memory (HBM)")}>
            HBM
          </Term>
          . Production engines fuse activations directly onto surrounding GEMMs
          or normalization steps inside on-chip SRAM.
        </p>
      </section>
    </>
  ),

  "llm-mechanics": () => (
    <>
      <p>
        Decoder-only LLMs turn inference into an autoregressive loop: encode the
        user’s input prompt once in parallel, then predict one new token per
        serial forward pass until emitting an end-of-sequence marker or reaching
        the generation limit.
      </p>
      <section>
        <h2
          id="llm-architecture"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.2.1 LLM architecture
        </h2>
        <p>
          Text enters a subword tokenizer producing integer{" "}
          <Term definition={defineTerm("Token")}>tokens</Term> (typically ~3–4
          English characters per token across vocabularies of 32k–150k entries).
          Each token indexes an embedding table into residual vectors, flows
          sequentially through <code>L</code> transformer layers, passes a final
          norm and language-model head to produce vocabulary{" "}
          <Term definition={defineTerm("Logits")}>logits</Term>, and runs
          sampling (temperature, top-k, top-p / nucleus) to draw one next token.
        </p>
        <SamplingExplorer />
      </section>
      <section>
        <h2
          id="transformer-blocks"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.2.2 Transformer blocks
        </h2>
        <p>
          Each decoder layer runs two residual sub-blocks in series: pre-norm +
          causal self-attention (mixing context backward across sequence
          positions) followed by pre-norm + gated MLP (transforming each token
          independently via SwiGLU projections). On modern weights, the MLP
          accounts for ~65–70% of parameters and dense FLOPs per layer, while
          attention owns quadratic prompt scaling and dynamic KV memory growth.
        </p>
      </section>
      <section>
        <h2
          id="attention"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.2.3 Attention
        </h2>
        <p>
          In causal generation, earlier tokens never change when new tokens
          arrive. Instead of recomputing key and value projections for the entire
          prefix on every step, serving engines persist past layer tensors inside
          the <Term definition={defineTerm("KV cache")}>KV cache</Term>. For{" "}
          <code>L</code> layers, <code>H_kv</code> key-value heads, head
          dimension <code>D</code>, and bytes per scalar <code>B</code>:
        </p>
        <blockquote>
          KV bytes per token = 2 × L × H_kv × D × B
        </blockquote>
        <p>
          Long contexts and high batch concurrency make the KV cache grow rapidly
          until it squeezes out free VRAM before compute saturates. Experiment
          with parameter count, GQA ratio, context length, and precision below:
        </p>
        <KvCacheCalculator />
      </section>
      <section>
        <h2 id="moe" className="scroll-mt-24 font-serif text-2xl font-medium">
          2.2.4 Mixture of Experts models
        </h2>
        <p>
          <Term definition={defineTerm("Mixture of Experts (MoE)")}>
            Mixture of Experts
          </Term>{" "}
          architectures (such as DeepSeek-V3, Mixtral, and Qwen-MoE) replace one
          large MLP with dozens or hundreds of specialized expert MLPs plus a
          learned gating router that selects only top-k (for example 2 or 8)
          experts per token.
        </p>
        <p>
          This decouples model intelligence from active compute per token: a
          671B-parameter MoE may activate only ~37B weights per token in FLOPs.
          Yet during inference you still pay full VRAM capacity for all experts—and
          at high batch concurrency, different requests activate different
          subsets of experts, turning grouped MoE GEMMs memory-bandwidth heavy
          unless paired with{" "}
          <BodyLink href="/chapters/techniques/parallelism">
            expert parallelism
          </BodyLink>{" "}
          and large global batches.
        </p>
      </section>
    </>
  ),

  "image-mechanics": () => (
    <>
      <p>
        Unlike text models that append one token at a time, visual generators
        operate over an entire spatial grid simultaneously and refine noise into
        a coherent frame over multiple denoising passes.
      </p>
      <section>
        <h2
          id="image-architecture"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.3.1 Image generation model architecture
        </h2>
        <p>
          Modern pipelines run three stages: a text encoder (CLIP / T5) embeds
          the prompt once, a{" "}
          <Term definition={defineTerm("Diffusion Transformer (DiT)")}>
            Diffusion Transformer (DiT)
          </Term>{" "}
          (replacing older U-Nets) iteratively predicts velocity or noise
          residuals across tokenized latent patches, and a VAE decoder upsamples
          the final compressed latent tensor (often 8×–16× smaller per side than
          pixel space) into final RGB pixels. Classifier-free guidance (CFG)
          doubles effective batch work by evaluating both conditional and
          unconditional prompts at each step.
        </p>
      </section>
      <section>
        <h2
          id="few-step"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.3.2 Few-step image generation models
        </h2>
        <p>
          A standard rectified-flow model taking 28–50 denoising steps runs the
          full DiT backbone dozens of times per image. Consistency distillation,
          step distillation, and adversarial flow tuning compress trajectories to
          4–8 steps (sometimes eliminating CFG altogether), delivering immediate
          4×–10× latency cuts without touching low-level CUDA code.
        </p>
      </section>
      <section>
        <h2
          id="video-generation"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.3.3 Video generation
        </h2>
        <p>
          Video models add a compressed temporal dimension to spatial latents,
          turning ~4,000 image patch tokens into 50,000–120,000+ spacetime
          tokens per clip. Quadratic 3D full attention across that sequence
          length dominates both runtime and activation memory, forcing
          multi-GPU parallelism and specialized sparse attention kernels to hit
          acceptable latencies.
        </p>
      </section>
    </>
  ),

  bottlenecks: () => (
    <>
      <p>
        Every inference optimization targets one of two physical walls inside
        silicon: how fast the chip multiplies numbers (compute throughput in
        FLOP/s) or how fast it streams weights and KV entries off VRAM (memory
        bandwidth in GB/s). The roofline model tells you in seconds which wall
        caps any kernel.
      </p>
      <section>
        <h2
          id="arithmetic-intensity"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.4.1 Ops:byte ratio and arithmetic intensity
        </h2>
        <p>
          <Term definition={defineTerm("Arithmetic intensity")}>
            Arithmetic intensity
          </Term>{" "}
          equals total floating-point operations divided by total bytes
          transferred across HBM for an operation. Meanwhile, every GPU has a
          hardware{" "}
          <Term definition={defineTerm("Ops:byte ratio")}>
            ops:byte ridge point
          </Term>{" "}
          equal to peak Tensor Core FLOP/s divided by peak HBM bandwidth:
        </p>
        <blockquote>
          H100 BF16 ridge ≈ 989 TFLOP/s ÷ 3.35 TB/s ≈ 295 FLOP/byte
        </blockquote>
        <p>
          Below 295 FLOP/byte, arithmetic cores sit idle waiting for bytes
          (memory-bandwidth bound); above 295 FLOP/byte, math units saturate
          completely (compute bound).
        </p>
        <Roofline />
      </section>
      <section>
        <h2
          id="llm-bottlenecks"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.4.2 LLM inference bottlenecks
        </h2>
        <p>
          <strong>Prefill</strong> evaluates all <code>S</code> prompt tokens
          together in large <code>M = S</code> GEMMs: even a 512-token prompt in
          BF16 approaches arithmetic intensity ~256+ FLOP/byte, pushing Tensor
          Cores past the ridge point (<strong>compute bound</strong>).
        </p>
        <p>
          <strong>Decode</strong> generates one token per sequence, so for batch
          size <code>B = 1</code> in BF16 (2 bytes/weight), arithmetic intensity
          is roughly <code>2 FLOP / 2 bytes = 1 FLOP/byte</code>—nearly{" "}
          <strong>300× below the H100 ridge point</strong>. You must raise
          concurrent batch size toward ~200+ active tokens (or shrink bytes
          moved via FP8/FP4 quantization) before decode stops leaving compute on
          the table.
        </p>
      </section>
      <section>
        <h2
          id="image-bottlenecks"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          2.4.3 Image generation inference bottlenecks
        </h2>
        <p>
          Because a diffusion step attends over thousands of visual patch tokens
          in one pass even at batch size 1, every denoising step sits solidly to
          the right of the roofline ridge. Optimizing image generators therefore
          focuses on FP8/FP4 Tensor Core throughput, kernel fusion, and taking
          fewer denoising steps—not large-batch scheduling.
        </p>
      </section>
    </>
  ),

  "optimizing-attention": () => (
    <>
      <p>
        Naïve scaled dot-product attention computes{" "}
        <code>softmax(Q Kᵀ / √d) V</code> by writing the full{" "}
        <code>N × N</code> attention matrix out to off-chip HBM and reading it
        back twice (for softmax normalization and multiplication by <code>V</code>
        ). On long sequences (32k–128k tokens), that intermediate traffic
        becomes enormous and causes OOM crashes long before FLOPs run out.
      </p>
      <p>
        <Term definition={defineTerm("FlashAttention")}>FlashAttention</Term>{" "}
        solves the memory bottleneck without approximation: it breaks queries,
        keys, and values into small tiles that fit inside ultra-fast on-chip{" "}
        <Term definition={defineTerm("Static Random-Access Memory (SRAM)")}>
          SRAM
        </Term>
        , computes online numerically stable softmax incrementally across tiles,
        and writes only the final output back to HBM.
      </p>
      <p>
        On the architectural side,{" "}
        <Term definition={defineTerm("Grouped-Query Attention (GQA)")}>
          Grouped-Query Attention (GQA)
        </Term>{" "}
        lets groups of query heads (for instance 8 Q heads) share a single KV
        head, cutting KV cache footprint and HBM decode reads by 8×. Multi-Head
        Latent Attention (MLA) goes even further by projecting keys and values
        into a compact shared low-rank latent vector cached cleanly in VRAM.
      </p>
    </>
  ),
};
