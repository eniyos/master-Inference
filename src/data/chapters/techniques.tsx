import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { Disaggregation } from "@/components/simulators/disaggregation";
import { NumberFormats } from "@/components/simulators/number-formats";
import { PrefixCache } from "@/components/simulators/prefix-cache";
import { Speculation } from "@/components/simulators/speculation";
import { defineTerm } from "@/lib/glossary";

export const TECHNIQUES_SECTIONS: Record<string, () => React.ReactNode> = {
  quantization: () => (
    <>
      <p>
        During decode, generating each token requires reading every weight from{" "}
        <Term definition={defineTerm("High-Bandwidth Memory (HBM)")}>HBM</Term>{" "}
        once. Shrinking parameters from 16-bit BF16 to 8-bit FP8 or 4-bit NVFP4
        cuts memory footprint and HBM traffic by 2×–4× while unlocking
        2×–8× faster Tensor Core instructions during compute-bound prefill—if
        you control outlier distortion cleanly.
      </p>
      <section>
        <h2
          id="number-formats"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.1.1 Number formats
        </h2>
        <p>
          <Term definition={defineTerm("BF16")}>BF16</Term> allocates 8 exponent
          bits (same dynamic range as FP32) and 7 mantissa bits, eliminating
          overflow risk during training. For serving, smaller floating-point and
          integer formats trade precision for density:
        </p>
        <ul>
          <li>
            <strong>FP8 (`E4M3` / `E5M2`):</strong> Native on Ada, Hopper, and
            Blackwell Tensor Cores. Weights and forward activations typically
            use <code>E4M3</code> (higher mantissa accuracy) paired with per-tensor
            or per-block scale factors.
          </li>
          <li>
            <strong>INT4 &{" "}
            <Term definition={defineTerm("NVFP4")}>NVFP4</Term> / MXFP4:</strong>{" "}
            Four-bit weights pack 4× denser than BF16. Because only 16 discrete
            values exist per nibble, tiny 16- or 32-element microscaling groups
            store a shared{" "}
            <Term definition={defineTerm("Scale factor (quantization)")}>
              FP8 scale factor
            </Term>{" "}
            per block so one extreme outlier weight never wipes out precision for
            the rest of a channel.
          </li>
        </ul>
        <NumberFormats />
      </section>
      <section>
        <h2
          id="quant-approaches"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.1.2 Quantization approaches
        </h2>
        <ul>
          <li>
            <strong>
              <Term definition={defineTerm("Weights-only quantization")}>
                Weights-only quantization
              </Term>{" "}
              (W4A16 — AWQ, GPTQ, Marlin):
            </strong>{" "}
            Stores weights in INT4 and dequantizes on the fly into BF16 inside
            SRAM/registers right before Tensor Core math. Maximizes small-batch
            decode speedups and fits huge models onto fewer GPUs, though prefill
            compute remains BF16-limited.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("Quantization (post-training)")}>
                Post-training weight + activation quantization
              </Term>{" "}
              (W8A8 FP8 / W4A4 FP4):
            </strong>{" "}
            Uses a small unlabeled calibration set (~128–512 domain samples) to
            clip or smooth activation outliers (`SmoothQuant`, dynamic FP8
            scaling), accelerating both memory-bound decode AND compute-bound
            prefill.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("Quantization-aware training")}>
                Quantization-aware training (QAT)
              </Term>
              :
            </strong>{" "}
            Simulates fake quantization during fine-tuning so parameters adapt
            before exporting 4-bit checkpoints—often recovering nearly all quality
            gap on reasoning and coding tasks.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="quality-impact"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.1.3 Measuring quality impact
        </h2>
        <p>
          Never rely on WikiText perplexity alone to clear a quantized checkpoint
          for production. Quantization affects sparse tail behaviors first:
          multi-step JSON tool arguments, long-context needle retrieval across
          32k+ tokens, code diff syntax, and multilingual edge tokens. Always
          compare BF16 and quantized outputs side-by-side on your product’s{" "}
          <BodyLink href="/chapters/prerequisites/model-selection">
            task eval suite
          </BodyLink>
          —and keep sensitive layers (RMSNorm, MoE routers, LM heads, first/last
          blocks) in BF16 or FP8.
        </p>
      </section>
    </>
  ),

  "speculative-decoding": () => (
    <>
      <p>
        Standard autoregressive decode sits miles below the GPU’s arithmetic
        intensity ridge at low concurrency because verifying 1 token reads the
        entire model weight matrix while verifying 4–8 candidate tokens reads
        that exact same weight matrix in nearly the exact same wall time.{" "}
        <Term definition={defineTerm("Speculative decoding")}>
          Speculative decoding
        </Term>{" "}
        exploits those idle Tensor Core FLOPs to draft <code>γ</code> lookahead
        tokens cheaply and verify them all in one parallel forward pass—using
        lossless rejection sampling so output distributions remain identical to
        the target model.
      </p>
      <Speculation />
      <section>
        <h2
          id="draft-target"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.2.1 Draft-target speculative decoding
        </h2>
        <p>
          A compact draft model (for example Llama-3.2-1B or an aggressive 4-bit
          quantized cousin) autoregressively generates <code>γ = 4–6</code>{" "}
          tokens quickly, and the flagship 70B target model evaluates all{" "}
          <code>γ + 1</code> positions together in one mini-prefill pass. Once
          token <code>i</code> passes acceptance, you emit it immediately; the
          first rejected token discards suffix guesses and samples a corrected
          bonus token from the residual distribution.
        </p>
      </section>
      <section>
        <h2 id="medusa" className="scroll-mt-24 font-serif text-2xl font-medium">
          5.2.2 Medusa
        </h2>
        <p>
          <Term definition={defineTerm("Medusa (speculation)")}>Medusa</Term>{" "}
          avoids orchestrating a separate draft checkpoint by attaching several
          lightweight parallel projection heads onto the target model’s final
          hidden state, generating multiple future positions simultaneously and
          verifying top combinations inside one tree-attention mask.
        </p>
      </section>
      <section>
        <h2 id="eagle" className="scroll-mt-24 font-serif text-2xl font-medium">
          5.2.3 EAGLE
        </h2>
        <p>
          Because predicting future tokens purely from top hidden states loses
          sampling determinism on the previous step,{" "}
          <Term definition={defineTerm("EAGLE (speculation)")}>EAGLE</Term>{" "}
          (EAGLE-2 / EAGLE-3) runs an ultra-lightweight autoregressive draft
          transformer conditioned on both second-to-top target features and the
          actual sampled tokens—raising mean acceptance lengths substantially
          while adding tiny parameter overhead.
        </p>
      </section>
      <section>
        <h2 id="ngram" className="scroll-mt-24 font-serif text-2xl font-medium">
          5.2.4 N-gram speculation and lookahead decoding
        </h2>
        <p>
          <Term definition={defineTerm("N-gram speculation")}>
            N-gram (prompt lookup) speculation
          </Term>{" "}
          extracts repeating candidate spans straight out of the prompt and prior
          output—requiring zero extra model weights or training. On code edits,
          RAG grounded citations, SQL/JSON templates, and document rewriting,
          exact substrings recur constantly and yield impressive free speedups.
        </p>
      </section>
    </>
  ),

  caching: () => (
    <>
      <p>
        Production agent loops, multi-turn chats, and coding copilots rarely send
        fresh unrelated prompts—90% or more of input tokens often repeat the
        same system prompt, tool definitions, retrieved codebase files, and
        earlier conversation turns. Storing and reusing those computed{" "}
        <Term definition={defineTerm("KV cache")}>KV cache</Term> pages cuts
        prefill FLOPs dramatically and slashes TTFT.
      </p>
      <section>
        <h2
          id="prefix-caching"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.3.1 Prefix caching and KV cache re-use
        </h2>
        <p>
          <Term definition={defineTerm("Prefix caching")}>Prefix caching</Term>{" "}
          indexes fixed-size KV pages by content hash of their leading token
          prefix (as in vLLM’s automatic prefix caching or SGLang’s{" "}
          <code>RadixAttention</code> tree). Whenever a new request begins with
          matching prefix blocks, prefill starts directly at the first diverging
          token—converting a 2-second 16k prefill into a ~40 ms suffix pass.
        </p>
        <PrefixCache />
      </section>
      <section>
        <h2
          id="cache-storage"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.3.2 Where to store the KV cache
        </h2>
        <p>
          KV memory spans a tiered storage hierarchy governed by eviction policy
          and fetch bandwidth:
        </p>
        <ul>
          <li>
            <strong>GPU HBM (fastest):</strong> Sub-millisecond reuse for hot
            active blocks; limited strictly by free VRAM headroom.
          </li>
          <li>
            <strong>Host CPU DRAM (via PCIe / NVLink-C2C):</strong> Holds
            hundreds of gigabytes of warm conversation states (like idle users
            reading responses for 30 seconds before replying). Fetching cached KVs
            over PCIe Gen5 (~64 GB/s) or Grace C2C (~900 GB/s) beats recomputing
            long contexts once prompts exceed several thousand tokens.
          </li>
          <li>
            <strong>Shared NVMe / Redis / LMCache tiers:</strong> Extends warm
            reuse across instances for massive multi-hour enterprise document
            contexts.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="cache-aware-routing"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.3.3 Cache-aware routing
        </h2>
        <p>
          Naïve round-robin load balancing destroys prefix caching as clusters
          grow: with 16 replicas, follow-up turns only hit the cached worker 1 in
          16 times (~6%). Prefix-aware consistent hashing or live radix-index
          routers pin multi-turn sessions and shared system prompt clusters onto
          specific replicas—raising hit rates back above 85% without adding
          hardware—while spilling overflow only when queue depth degrades TTFT.
        </p>
      </section>
      <section>
        <h2
          id="long-context"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.3.4 Long context handling
        </h2>
        <p>
          Processing a 100k-token prompt in a single uninterrupted prefill stalls
          every co-located decode user on the GPU for multiple seconds.{" "}
          <Term definition={defineTerm("Chunked prefill")}>
            Chunked prefill
          </Term>{" "}
          slices large inputs into fixed budgets (for instance 512–2,048 tokens)
          and piggybacks active decode tokens into the same step—bounding ITL
          jitter smoothly while keeping Tensor Cores utilized.
        </p>
      </section>
    </>
  ),

  parallelism: () => (
    <>
      <p>
        When a model’s weights plus active KV cache outgrow one GPU—or single-card
        memory bandwidth cannot satisfy strict per-stream TPS requirements—
        <Term definition={defineTerm("Model parallelism (overview)")}>
          model parallelism
        </Term>{" "}
        partitions layers or tensors across multiple accelerators.
      </p>
      <section>
        <h2
          id="tensor-parallelism"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.4.1 Tensor parallelism for lower latency
        </h2>
        <p>
          <Term definition={defineTerm("Tensor Parallelism (TP)")}>
            Tensor parallelism
          </Term>{" "}
          splits each transformer block’s attention heads and MLP weight matrices
          column/row-wise across <code>N</code> GPUs inside one fast{" "}
          <Term definition={defineTerm("NVLink")}>NVLink</Term> domain (typically
          TP=2, 4, or 8). All <code>N</code> GPUs compute every token together,
          multiplying aggregate HBM bandwidth and cutting decode step latency—at
          the cost of two latency-sensitive <code>AllReduce</code> barriers per
          layer. Never split TP across slower inter-node Ethernet/InfiniBand.
        </p>
      </section>
      <section>
        <h2
          id="expert-parallelism"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.4.2 Expert parallelism for higher throughput
        </h2>
        <p>
          For sparse{" "}
          <Term definition={defineTerm("Mixture of Experts (MoE)")}>MoE</Term>{" "}
          models with dozens or hundreds of experts,{" "}
          <Term definition={defineTerm("Expert Parallelism (EP)")}>
            expert parallelism
          </Term>{" "}
          assigns distinct subsets of whole experts to different GPUs and routes
          hidden vectors dynamically via <code>All-to-All</code> collectives.
          Pairing Data Parallelism (DP) across attention with wide EP across
          experts keeps KV cache local per replica while reaching much higher
          per-expert batch density than pure TP.
        </p>
      </section>
      <section>
        <h2
          id="multi-node"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.4.3 Multi-node inference
        </h2>
        <p>
          Models exceeding one 8× GPU node span multiple machines linked over{" "}
          <Term definition={defineTerm("InfiniBand")}>InfiniBand</Term> or
          RoCEv2 (or rack-scale NVLink domains like GB200 NVL72).{" "}
          <Term definition={defineTerm("Pipeline Parallelism (PP)")}>
            Pipeline parallelism
          </Term>{" "}
          assigns consecutive layer groups per node and transfers only small
          point-to-point hidden activations between stages, tolerating inter-node
          latency gracefully when paired with microbatching (while wide EP spans
          multi-node NVLink/RDMA for DeepSeek-scale MoE fleets).
        </p>
      </section>
    </>
  ),

  disaggregation: () => (
    <>
      <p>
        Colocating prefill and decode inside one shared worker forces two
        opposing hardware profiles onto the same GPU: prefill demands massive
        parallel Tensor Core FLOPs and triggers intermittent latency spikes,
        whereas decode wants high HBM bandwidth and rock-steady millisecond
        step cadences.{" "}
        <Term definition={defineTerm("Disaggregation")}>
          Prefill-decode disaggregation
        </Term>{" "}
        breaks the monolith into independent worker pools.
      </p>
      <section>
        <h2
          id="how-disagg-works"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.5.1 How disaggregation works
        </h2>
        <p>
          Incoming requests route first to a{" "}
          <Term definition={defineTerm("Prefill")}>prefill</Term> worker, which
          computes initial prompt attention, samples token zero, and streams the
          resulting KV cache pages layer-by-layer (over NVLink, InfiniBand, or
          NIXL RDMA) to a dedicated decode worker. The decode worker appends the
          request smoothly to its active continuous batch without ever
          suffering prefill head-of-line interference.
        </p>
        <Disaggregation />
      </section>
      <section>
        <h2
          id="when-disagg"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.5.2 When to use disaggregation
        </h2>
        <p>
          Disaggregation adds networking complexity and requires fast cluster
          fabrics (KV cache for a 32k prompt on a large model transfers
          gigabytes per request!). It wins decisively when:
        </p>
        <ul>
          <li>
            Average prompt lengths exceed several thousand tokens (RAG, coding
            agents, long-context analysis), so prefill bursts would heavily
            degrade P99 ITL on colocated instances.
          </li>
          <li>
            Both tight TTFT and smooth ITL SLAs matter simultaneously.
          </li>
          <li>
            Clusters are large enough to specialize pool parallelism or
            heterogeneous hardware (e.g., high-FLOP B200s on prefill, high-VRAM
            H200s on decode). Short-prompt small-cluster bots stay simpler and
            cheaper with colocated chunked prefill.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="dynamic-disagg"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          5.5.3 Dynamic disaggregation with NVIDIA Dynamo
        </h2>
        <p>
          Static cluster splits (for instance fixing 4 prefill GPUs and 12
          decode GPUs) waste capacity whenever traffic shifts from morning
          long-context batch summarization toward evening interactive chat.
          Planners inside{" "}
          <Term definition={defineTerm("NVIDIA Dynamo")}>NVIDIA Dynamo</Term>{" "}
          monitor live queue wait times across both pools and hot-reassign idle
          replicas between prefill and decode roles without restarting the
          cluster.
        </p>
      </section>
    </>
  ),
};
