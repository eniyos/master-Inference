import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { Autoscaling } from "@/components/simulators/autoscaling";
import { ColdStart } from "@/components/simulators/cold-start";
import { defineTerm } from "@/lib/glossary";

export const PRODUCTION_SECTIONS: Record<string, () => React.ReactNode> = {
  containerization: () => (
    <>
      <p>
        Moving a tuned model off a developer machine into reliable fleet
        execution starts with deterministic containers—designed carefully so
        gigabyte-heavy AI images don’t cripple cold starts or break across kernel
        ABI upgrades.
      </p>
      <section>
        <h2
          id="dependencies"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.1.1 Dependency management
        </h2>
        <p>
          ML containers fail far more often on dependency drift than business
          logic: mismatched{" "}
          <Term definition={defineTerm("CUDA driver")}>CUDA driver</Term> vs.{" "}
          <Term definition={defineTerm("CUDA runtime")}>CUDA runtime</Term> ABI
          boundaries, incompatible PyTorch/FlashInfer wheel builds, and wrong
          NCCL/InfiniBand fabrics. Three rules keep images fast and reliable:
        </p>
        <ul>
          <li>
            <strong>Decouple weights from image layers:</strong> Never bake
            50–150 GB of model weights directly inside the Docker image. Stream
            Safetensors from regional object storage or cached NVMe host volumes
            over high-throughput NICs at boot.
          </li>
          <li>
            <strong>Pin compiled wheels and CUDA base layers:</strong> Strip
            compilers, test fixtures, and unused toolkits into multi-stage builds
            so runtime images stay lean and pull rapidly.
          </li>
          <li>
            <strong>Pre-warm JIT / TensorRT / CUDA caches carefully:</strong>{" "}
            Ship compiled kernel caches when targeting homogeneous GPU SKUs so
            cold replicas avoid minutes of runtime compilation.
          </li>
        </ul>
      </section>
      <section>
        <h2 id="nims" className="scroll-mt-24 font-serif text-2xl font-medium">
          7.1.2 NIMs
        </h2>
        <p>
          NVIDIA <Term definition={defineTerm("NIM")}>NIM</Term> packages
          pre-tested TensorRT-LLM, vLLM, or SGLang engines paired with
          auto-selected GPU profiles, model downloaders, and standard
          OpenAI/Prometheus/health endpoints inside signed containers—trading
          custom engine modifications for rapid, vendor-supported deployment in
          regulated enterprise clouds.
        </p>
      </section>
    </>
  ),

  autoscaling: () => (
    <>
      <p>
        Real inference traffic swings sharply across time zones, product
        launches, and agent bursts. Autoscaling converts live request backlog
        into healthy GPU replicas fast enough to defend P99 latency SLOs without
        burning money keeping peak capacity warm 24/7.
      </p>
      <section>
        <h2
          id="concurrency-batching"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.2.1 Concurrency and batch sizing
        </h2>
        <p>
          Naïve CPU/GPU utilization alerts mislead inference teams: a decode GPU
          can show 95% SM utilization while queues back up due to KV cache
          exhaustion, or 30% SM utilization while memory bandwidth saturates.
          Drive scaling triggers from{" "}
          <Term definition={defineTerm("Batch sizing")}>in-flight request concurrency</Term>{" "}
          combined with KV cache utilization and queue wait time—scaling out
          early so headroom absorbs arrivals cleanly while{" "}
          <Term definition={defineTerm("Continuous batching (in-flight)")}>
            continuous batching
          </Term>{" "}
          packs active streams efficiently.
        </p>
        <Autoscaling />
      </section>
      <section>
        <h2
          id="cold-starts"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.2.2 Cold starts
        </h2>
        <p>
          A <Term definition={defineTerm("Cold start")}>cold start</Term> is
          every sequential step between &ldquo;scaler decides to add 1 replica&rdquo; and
          &ldquo;first user token emitted&rdquo;: node VM boot, container image pull,
          checkpoint weight download, CPU-to-GPU weight load, KV pool
          allocation, and CUDA graph capture. Even a 45-second cold start breaks
          online traffic if scale-up lags demand; fast warm NVMe weights,
          parallel Safetensors streaming, pre-cached container registries, and
          memory snapshots push cold starts down toward single digits.
        </p>
        <ColdStart />
      </section>
      <section>
        <h2
          id="routing"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.2.3 Routing, load balancing, and queueing
        </h2>
        <p>
          HTTP round-robin treats every LLM prompt identically—routing a huge
          64k prefill request onto a replica already saturating KV memory or
          sending turn #4 of a conversation away from its cached KV blocks.
          Inference-aware routers track active KV prefix hashes, real-time
          in-flight token budgets, and priority classes (interactive traffic
          ahead of asynchronous batch jobs).
        </p>
      </section>
      <section>
        <h2
          id="scale-to-zero"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.2.4 Scale to zero
        </h2>
        <p>
          <Term definition={defineTerm("Scale to zero")}>Scale to zero</Term>{" "}
          reclaims 100% of GPU lease spend when endpoints sit idle—indispensable
          for long-tail fine-tunes, staging previews, and internal batch tools.
          For latency-critical primary endpoints, maintain a minimal warm
          baseline covering overnight baseline QPS while scaling burst capacity
          elastically down to zero above it.
        </p>
      </section>
      <section>
        <h2
          id="component-scaling"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.2.5 Independent component scaling
        </h2>
        <p>
          Modern AI applications rarely invoke one isolated model: a voice or
          RAG pipeline chains CPU PDF parsers, L4 embedding/reranker GPUs, safety
          classifiers, and H200/B200 flagship LLMs. Isolate and scale every stage
          independently on its own queue depth so fast CPU/L4 stages never idle
          behind expensive multi-GPU flagship nodes.
        </p>
      </section>
    </>
  ),

  "multi-cloud": () => (
    <>
      <p>
        Top-end GPU capacity fluctuates continuously across cloud regions and
        providers. Hardcoding your production serving cluster to one single
        cloud availability zone turns regional stockouts or hardware maintenance
        windows into outage risk.
      </p>
      <section>
        <h2
          id="procurement"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.3.1 GPU procurement
        </h2>
        <p>
          Combine three procurement tiers cleanly: multi-year or quarterly
          reserved capacity covering steady 24/7 baseline traffic at maximum
          discount, on-demand pools across primary hyperscalers and specialized
          neoclouds for predictable diurnal peaks, and interruptible spot GPUs
          with idempotent retry queues for offline batch workloads.
        </p>
      </section>
      <section>
        <h2
          id="geo-routing"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.3.2 Geo-aware load balancing
        </h2>
        <p>
          While one extra 60 ms across the Atlantic vanishes inside a 30-second
          offline job, it takes up nearly a third of an interactive voice agent’s
          TTFT budget. Route interactive streams to the nearest healthy regional
          GPU cluster first, spilling across regions or secondary clouds only when
          local queues breach TTFT thresholds or residency rules allow.
        </p>
      </section>
      <section>
        <h2
          id="reliability"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.3.3 Building for reliability
        </h2>
        <p>
          Datacenter GPUs fail far more frequently than stateless web CPUs—HBM
          uncorrectable ECC errors, Xid thermal resets, and NVLink flaps occur
          routinely across large clusters. Automate continuous DCGM health
          checks, instant traffic draining off degraded nodes, and multi-cloud
          workload-plane failover on the{" "}
          <Term definition={defineTerm("Workload plane (multi-cloud)")}>
            workload plane
          </Term>{" "}
          so single-node hardware hangs never escalate into customer-visible
          errors.
        </p>
      </section>
      <section>
        <h2
          id="security"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.3.4 Security and compliance
        </h2>
        <p>
          Production B2B deployments require end-to-end TLS, zero data retention
          in inference server logs or shared KV storage, strict tenant isolation
          when routing LoRA adapters or prefix caches, VPC PrivateLink peering,
          and verified regional data residency (SOC 2, HIPAA, GDPR) across every
          overflow cloud in the pool.
        </p>
      </section>
    </>
  ),

  "testing-deployment": () => (
    <>
      <p>
        Shipping new checkpoints, quantization formats, or engine upgrades
        requires rollout safety that protects active SSE streams while verifying
        real quality, latency, and cost metrics under live load.
      </p>
      <section>
        <h2
          id="zero-downtime"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.4.1 Zero-downtime deployment
        </h2>
        <p>
          Never terminate running GPU replicas before spinning up replacements:
          10-second+ checkpoint reloads guarantee dropped connections. Use{" "}
          <Term definition={defineTerm("Canary deployment")}>canary</Term> or
          blue-green rollouts: start the new replica set, pass synthetic
          golden-prompt functional and schema assertions, shift 5%→25%→100% of
          traffic while monitoring TTFT/ITL/error SLOs, and drain old replicas
          gracefully until active token streams complete cleanly.
        </p>
      </section>
      <section>
        <h2
          id="cost-estimation"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.4.2 Cost estimation
        </h2>
        <p>
          Compute true serving unit cost from measured SLA-compliant{" "}
          <strong>goodput</strong> and realized fleet utilization—not theoretical
          benchmark peaks:
        </p>
        <blockquote>
          Cost per 1M output tokens = (GPU $/hour ÷ 3,600) × 1,000,000 ÷
          (Peak TPS at SLA × Realized Utilization)
        </blockquote>
        <p>
          Always include scale headroom buffers, cold-start overlap minutes, and
          cross-AZ/egress charges so margin models hold under real diurnal
          patterns.
        </p>
      </section>
      <section>
        <h2
          id="observability"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.4.3 Observability
        </h2>
        <p>
          Standard HTTP 200/500 counters miss almost every subtle inference
          failure mode. Export Prometheus metrics and distributed traces per
          endpoint tracking: TTFT & ITL percentiles (`p50`/`p95`/`p99`), queue
          wait vs. execution time, live KV cache memory utilization & block
          eviction/preemption counts, prefix cache hit ratio, tokens per request
          histograms, and GPU ECC / clock throttling alarms.
        </p>
      </section>
    </>
  ),

  "client-code": () => (
    <>
      <p>
        Even sub-millisecond CUDA kernels feel sluggish if client code wastes
        hundreds of milliseconds opening fresh TLS connections per turn, buffers
        streaming chunks awkwardly, or triggers cascading retry storms during
        micro-spikes.
      </p>
      <section>
        <h2
          id="client-latency"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.5.1 Client latency overhead
        </h2>
        <p>
          Persist HTTP/2 keep-alive connection pools between application backends
          and inference clusters to skip repeated 100–250 ms TCP+TLS handshakes,
          colocate orchestration servers in the same metro region as primary GPU
          clusters, and enforce strict per-turn timeouts with bounded exponential
          backoff + jitter so transient hiccups don’t double cluster load via
          retry storms.
        </p>
      </section>
      <section>
        <h2
          id="async-inference"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.5.2 Asynchronous inference
        </h2>
        <p>
          Long video generations, deep agent workflows, and large batch
          extraction pipelines exceed clean HTTP timeout limits (often 60–300 s
          at load balancers). Submit long tasks via durable job queues returning
          a request ID immediately, then deliver completion via signed webhooks
          or lightweight polling status endpoints.
        </p>
      </section>
      <section>
        <h2
          id="streaming-protocols"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          7.5.3 Streaming and protocol support
        </h2>
        <ul>
          <li>
            <strong>Server-Sent Events (SSE):</strong> Unidirectional HTTP
            streaming standard for LLM token deltas (`OpenAI Chat Completions` /
            `Responses`), easy to proxy through CDNs and edge runtimes.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("WebSocket")}>WebSockets</Term> &{" "}
              WebRTC:
            </strong>{" "}
            Full-duplex low-jitter transport required by real-time voice and
            live video agents where barge-in interruptions and bidirectional audio
            frames flow simultaneously.
          </li>
          <li>
            <strong>
              <Term definition={defineTerm("gRPC")}>gRPC</Term>:
            </strong>{" "}
            Binary HTTP/2 framing favored between internal backend services,
            embeddings fleets, and Triton/NIM pools where typed schemas and tight
            serialization throughput matter.
          </li>
        </ul>
      </section>
    </>
  ),

  closing: () => (
    <>
      <p>
        Inference engineering moves quickly at the surface—new GPU architectures,
        fresher serving engines, smarter quantization schemes, and shifting
        open-weight leaders arrive every few months—yet the underlying physics
        barely budges.
      </p>
      <p>
        Every decision in this book comes back to one disciplined loop:
      </p>
      <ol>
        <li>
          <strong>Measure real constraints first:</strong> Know your workload’s
          TTFT vs. ITL budgets, prompt lengths, arrival shape, and unit cost
          targets before changing a flag.
        </li>
        <li>
          <strong>Locate the active bottleneck on the roofline:</strong> Is the
          request compute bound (prefill, large batch, diffusion), memory-bandwidth
          bound (small-batch decode), VRAM-capacity bound (weights + KV cache),
          or stalled in infrastructure queues and cold starts?
        </li>
        <li>
          <strong>Buy the simplest fix that clears the bar:</strong> Pick a
          smaller distilled model before sharding across nodes; turn on
          continuous batching, FP8/AWQ, and prefix caching before building custom
          disaggregation pools; add multi-cloud autoscaling once utilization and
          reliability demand it.
        </li>
      </ol>
      <p>
        Keep profiling against realistic traffic, verify quality evals on every
        optimization, and re-check whether scale has moved you onto a new rung of
        the stack—and you will build fast, economical AI systems that stay calm
        when real demand arrives.
      </p>
      <p>
        Continue exploring the{" "}
        <BodyLink href="/chapters/glossary">213-term glossary</BodyLink> or the
        primary papers collected in{" "}
        <BodyLink href="/chapters/reading">Further reading</BodyLink>.
      </p>
    </>
  ),
};
