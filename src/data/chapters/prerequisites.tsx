import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { AppArchetypes } from "@/components/simulators/app-archetypes";
import { CostCrossover } from "@/components/simulators/cost-crossover";
import { LatencyPercentiles } from "@/components/simulators/latency-percentiles";
import { TokenStream } from "@/components/simulators/token-stream";
import { defineTerm } from "@/lib/glossary";

export const PREREQUISITES_SECTIONS: Record<string, () => React.ReactNode> = {
  "scale-and-specialization": () => (
    <>
      <p>
        Before spinning up GPU instances or benchmarking serving engines, answer
        a fundamental economic question: should this workload pay per token on a{" "}
        <Term definition={defineTerm("Application Programming Interface (API)")}>
          shared model API
        </Term>
        , or run on dedicated GPUs?
      </p>
      <p>
        Per-token billing scales linearly from zero: send zero requests overnight
        and pay zero dollars. Dedicated hardware is a{" "}
        <strong>step function</strong>: once you provision an H100 node, you pay
        its full hourly lease whether it generates 2,000 tokens per second or sits
        at 3% overnight idle.
      </p>
      <CostCrossover />
      <p>
        Look closely at how{" "}
        <Term definition={defineTerm("Utilization")}>utilization</Term> shifts
        the crossover point:
      </p>
      <ul>
        <li>
          <strong>Peak-to-trough traffic swings:</strong> Consumer chat apps and
          regional B2B workflows often see 5×–10× more demand at midday than at 3
          a.m. A fleet sized statically for peak sits below 30%–40% average
          utilization unless rapid autoscaling shrinks replicas overnight or
          backfills idle cycles with offline batch jobs.
        </li>
        <li>
          <strong>Hidden non-volume reasons for dedicated GPUs:</strong> Teams
          also migrate off shared endpoints before hitting pure volume crossover
          when they need domain fine-tuned weights, quantized custom
          checkpoints, deterministic P99 latency isolated from noisy neighbors,
          or strict VPC data residency.
        </li>
      </ul>
    </>
  ),

  "about-your-app": () => (
    <>
      <p>
        Inference optimizations only make sense relative to what your application
        actually does. A real-time IDE autocomplete loop, a midnight document
        extraction pipeline, and an enterprise rag copilot require opposite engine
        configurations even when running the exact same model weights.
      </p>
      <AppArchetypes />
      <section>
        <h2
          id="ai-native"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.2.1 AI-native applications
        </h2>
        <p>
          In an{" "}
          <Term definition={defineTerm("AI-native application")}>
            AI-native application
          </Term>
          , the model is not an optional &ldquo;summarize&rdquo; button tucked into a sidebar—it
          is the core execution loop of the product. Multi-turn coding agents,
          real-time voice companions, and live copilots often chain 5–20 serial
          model calls, tool executions, and retrieval steps per user turn.
        </p>
        <p>
          At that multiplier, small latency regressions compound rapidly: an
          extra 400 ms per tool step turns an 8-step agent trace into more than
          three extra seconds of dead air. Designing around prefix reuse, compact
          structured outputs, and streaming UI feedback is architectural, not an
          afterthought.
        </p>
      </section>
      <section>
        <h2
          id="online-offline"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.2.2 Online versus offline
        </h2>
        <p>
          Inference workloads divide into two fundamentally different scheduling
          regimes:
        </p>
        <ul>
          <li>
            <strong>Online (interactive) inference:</strong> A human or synchronous
            API client blocks waiting for the stream. Prioritize low TTFT,
            smooth inter-token cadence, headroom below 70% GPU saturation, and
            pre-warmed replicas so bursts never queue.
          </li>
          <li>
            <strong>Offline (batch) inference:</strong> Synthetic data generation,
            large-scale evaluations, nightly embeddings, and document backfills
            submit queues where nobody watches token-by-token progress. Maximize
            batch sizes toward the roofline ridge, tolerate interruptible spot
            GPUs, and optimize purely for dollars per million tokens.
          </li>
        </ul>
      </section>
      <section>
        <h2
          id="consumer-b2b"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.2.3 Consumer versus B2B
        </h2>
        <p>
          Consumer apps face harsh viral spikes, extreme price sensitivity, and
          unpredictable abandonment if streaming stalls—favoring fast, distilled
          models and aggressive scale-out elasticity. B2B platforms typically
          carry contractual uptime and P95/P99 SLAs, long shared enterprise
          contexts that reward{" "}
          <Term definition={defineTerm("Prefix caching")}>prefix caching</Term>,
          and strict multi-tenant security and compliance boundaries.
        </p>
      </section>
    </>
  ),

  "model-selection": () => (
    <>
      <p>
        The single highest-leverage inference optimization happens before you
        open a profiler: serve the smallest model that meets your quality bar.
        Dropping from a 70B dense checkpoint to a well-adapted 8B model slashes
        VRAM needs nearly 9×, fits comfortably onto a single GPU without{" "}
        <Term definition={defineTerm("Tensor Parallelism (TP)")}>
          tensor parallelism
        </Term>{" "}
        communication overhead, and unlocks dramatically larger batch sizes.
      </p>
      <section>
        <h2
          id="model-evaluation"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.3.1 Model evaluation
        </h2>
        <p>
          Public leaderboards are only a coarse filter for model capability. An
          assistant scoring top marks on math competitions can still fail badly
          on your JSON function-calling schemas, domain jargon, or refusal
          calibration.
        </p>
        <p>
          Assemble a curated{" "}
          <Term definition={defineTerm("Benchmark (intelligence)")}>
            intelligence benchmark
          </Term>{" "}
          of 100–500 representative production examples paired with automated
          grading (exact schema checks, unit tests, or calibrated LLM judges)
          before choosing a model—and re-run that exact suite whenever testing
          quantization, speculative drafting, or prompt compression.
        </p>
      </section>
      <section>
        <h2
          id="fine-tuning"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.3.2 Fine-tuning for domain-specific quality
        </h2>
        <p>
          Prompt engineering with long 4,000-token system instructions and
          few-shot examples burns prefill compute and KV cache memory on every
          single call.{" "}
          <Term definition={defineTerm("Fine-tuning")}>Fine-tuning</Term> folds
          those recurring instructions, output formatting rules, and domain
          reasoning habits directly into model weights.
        </p>
        <p>
          Even parameter-efficient LoRA fine-tunes can make an 8B–14B open
          model match a much larger generalist prompt on narrow extraction,
          routing, or classification tasks while cutting input tokens substantially.
        </p>
      </section>
      <section>
        <h2
          id="distillation"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.3.3 Distillation
        </h2>
        <p>
          <Term definition={defineTerm("Distillation")}>Distillation</Term>{" "}
          uses a strong frontier teacher model to generate synthetic training
          traces, chain-of-thought rationales, or logits that supervise a smaller
          student model. You spend offline batch compute once to purchase
          permanent latency and unit-cost reductions on every future production
          request.
        </p>
      </section>
    </>
  ),

  "latency-throughput": () => (
    <>
      <p>
        Saying a model &ldquo;feels slow&rdquo; hides which part of execution actually
        stalled. Inference engineering replaces vague impressions with
        phase-specific metrics and tail distributions measured from the client’s
        perspective.
      </p>
      <section>
        <h2
          id="percentiles"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.4.1 Latency percentiles
        </h2>
        <p>
          Production inference latencies never follow a symmetric bell curve—they
          are heavily right-skewed. Even if median latency looks comfortable at
          350 ms, queue spikes behind huge prompts, Python GC pauses, KV cache
          evictions, or cold-start scale-outs push the slowest requests out to
          5–15 seconds. Track{" "}
          <Term definition={defineTerm("Latency percentiles (P50, P90, P95, P99)")}>
            P50, P90, P95, and P99
          </Term>{" "}
          separately rather than relying on averages: P99 determines what your
          heaviest multi-turn power users suffer through daily.
        </p>
        <LatencyPercentiles />
      </section>
      <section>
        <h2
          id="end-to-end"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          1.4.2 End-to-end metrics
        </h2>
        <p>
          Break every streaming LLM response into distinct clocks that stress
          completely different hardware subsystems:
        </p>
        <ul>
          <li>
            <strong>
              <Term definition={defineTerm("Time to First Token (TTFT)")}>
                TTFT (Time to First Token)
              </Term>
              :
            </strong>{" "}
            Network round-trip + queue wait + prefill duration until the very
            first token arrives. Governed by prompt length, GPU Tensor Core
            FLOP/s, and{" "}
            <BodyLink href="/chapters/techniques/caching">
              prefix cache
            </BodyLink>{" "}
            reuse.
          </li>
          <li>
            <strong>TPOT / ITL (Time Per Output Token / Inter-Token Latency):</strong>{" "}
            Milliseconds between successive generated tokens. Governed primarily
            by HBM memory bandwidth and active batch concurrency.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("Tokens per second (TPS)")}>
                Output TPS & End-to-End Latency
              </Term>
              :
            </strong>{" "}
            Per-stream generation rate (roughly <code>1000 / ITL_ms</code>) and
            total wall-clock completion time (<code>TTFT + N × ITL</code>), which
            matters most for non-streaming structured JSON and tool calls.
          </li>
          <li>
            <strong>Total System Throughput & Goodput:</strong> Aggregate tokens
            per second across all concurrent users—discounted to count only
            requests meeting your target TTFT and ITL SLOs.
          </li>
        </ul>
        <TokenStream />
        <p>
          Try scrubbing the sliders above: shortening TTFT fixes immediate
          perceived responsiveness, while faster TPOT shrinks total waiting time
          once responses stretch past a couple hundred tokens.
        </p>
      </section>
    </>
  ),
};
