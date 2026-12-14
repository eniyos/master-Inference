import * as React from "react";
import { BodyLink } from "@/components/book/body-link";
import { Term } from "@/components/book/term";
import { DiffusionSteps } from "@/components/simulators/diffusion-steps";
import { VoicePipeline } from "@/components/simulators/voice-pipeline";
import { defineTerm } from "@/lib/glossary";

export const MODALITIES_SECTIONS: Record<string, () => React.ReactNode> = {
  vlms: () => (
    <>
      <p>
        A <Term definition={defineTerm("Vision-language model (VLM)")}>vision-language model</Term>{" "}
        couples a Vision Transformer (ViT) encoder and lightweight projection
        adapter directly onto a standard causal LLM decoder. Once images encode
        into dense visual embedding tokens alongside text, the rest of the
        generation loop reuses the exact LLM engine toolkit—with prefill and KV
        cache scaling shaped sharply by image resolution.
      </p>
      <section>
        <h2
          id="video-processing"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.1.1 Video processing for vision language models
        </h2>
        <p>
          A high-resolution image often expands into 500–2,000 visual tokens;
          sampling video at multiple frames per second inflates prompts into
          tens of thousands of visual tokens per request. Production VLM servers
          offload video container demuxing and frame decode onto hardware NVDEC
          units or fast CPU worker pools so GPU tensor cores never sit blocked
          waiting on JPEG/H.264 decoding, use adaptive dynamic resolution tiling
          / spatiotemporal token pooling, and persist visual prefix KV blocks
          across multi-turn questions over the same clip.
        </p>
      </section>
      <section>
        <h2
          id="omni-modal"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.1.2 Omni-modal models
        </h2>
        <p>
          Native omni-modal architectures accept interleaved audio chunks, video
          frames, images, and text and output synchronized text and audio tokens.
          Serving them smoothly demands asynchronous multi-stage pipelines so slow
          high-resolution encoder bursts overlap cleanly with active decoder
          steps instead of stalling real-time audio playout.
        </p>
      </section>
    </>
  ),

  embeddings: () => (
    <>
      <p>
        An <Term definition={defineTerm("Embedding model")}>embedding model</Term>{" "}
        turns text, code, or images into fixed-dimension dense vectors for
        semantic search, hybrid RAG retrieval, reranking, and clustering. Every
        request executes a single parallel{" "}
        <Term definition={defineTerm("Prefill")}>prefill</Term>-style forward
        pass—with zero autoregressive decode steps and zero persistent KV
        cache.
      </p>
      <section>
        <h2
          id="embedding-architecture"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.2.1 Embedding model architecture
        </h2>
        <p>
          Embeddings run either bidirectional encoder transformers (BERT / RoBERTa
          / ModernBERT variants pooling hidden states via mean or CLS pooling)
          or causal decoder models adapted with bidirectional attention masks
          and last-token pooling.{" "}
          <Term
            definition={defineTerm("Matryoshka representations (embeddings)")}
          >
            Matryoshka Representation Learning (MRL)
          </Term>{" "}
          concentrates coarse semantic signal into early vector dimensions so
          downstream vector databases can truncate 1024-dim vectors down to 256
          or 128 floats with tiny recall loss and massive RAM savings.
        </p>
      </section>
      <section>
        <h2
          id="embedding-inference"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.2.2 Embedding model inference
        </h2>
        <p>
          With zero sequential decode, embedding servers are purely compute-bound
          once batched. Standard Python FastAPI loops quickly become CPU
          tokenization bottlenecks before Tensor Cores saturate. Use dedicated
          engines (`Text Embeddings Inference (TEI)`, `TensorRT`, or `vLLM`
          pooling mode), length-bucketing or unpadded FlashAttention varlen
          batches so short queries avoid wasting FLOPs on padding tokens, and FP8
          or FP16 precision on economical GPUs like L4s.
        </p>
      </section>
    </>
  ),

  asr: () => (
    <>
      <p>
        <Term definition={defineTerm("Automatic Speech Recognition (ASR)")}>
          Automatic Speech Recognition (ASR)
        </Term>{" "}
        models (such as Whisper or Conformer-CTC/Transducer architectures) convert
        raw audio waveforms into structured transcripts—serving two starkly
        different latency shapes.
      </p>
      <section>
        <h2
          id="single-chunk"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.3.1 Single-chunk latency optimization
        </h2>
        <p>
          Conversational voice agents cannot finalize an utterance until{" "}
          <Term definition={defineTerm("Voice activity detection (VAD)")}>
            voice activity detection (VAD)
          </Term>{" "}
          confirms end-of-turn silence (~150–300 ms). The ASR encoder processes
          the short mel-spectrogram window once in milliseconds, leaving decoder
          token steps (if encoder-decoder like Whisper) as the main latency
          slice—accelerated via continuous batching, CTranslate2/TensorRT-LLM, or
          streaming single-pass CTC/RNN-T models.
        </p>
      </section>
      <section>
        <h2
          id="long-file"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.3.2 Long file latency optimization
        </h2>
        <p>
          Because Whisper processes 30-second receptive windows, sequential
          decoding of a 2-hour podcast requires 240 dependent passes back to
          back. Running VAD upstream slices long audio cleanly at natural
          silence boundaries so a cluster transcribes all chunks simultaneously in
          one batched sweep—compressing multi-minute transcode latency down to a
          handful of seconds.
        </p>
      </section>
      <section>
        <h2
          id="diarization"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.3.3 Diarization
        </h2>
        <p>
          <Term definition={defineTerm("Diarization")}>Diarization</Term> solves
          "who spoke when" by segmenting speaker turns, extracting speaker
          identity embeddings (`pyannote` / ECAPA-TDNN), and clustering speakers
          globally across the whole recording—meaning final speaker IDs cannot
          stabilize fully until the entire stream finishes, though windowed
          re-clustering gives responsive incremental updates for live calls.
        </p>
      </section>
    </>
  ),

  tts: () => (
    <>
      <p>
        Human turn-taking feels crisp below ~500 ms and awkward past ~1 second.
        Because a cascaded voice agent chains VAD end-of-turn detection → ASR
        → LLM prefill & first clause → TTS synthesis → network playout, audio
        stages cannot wait sequentially for complete text responses.
      </p>
      <section>
        <h2
          id="streaming-tts"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.4.1 Streaming real-time text to speech
        </h2>
        <p>
          Streaming TTS pipelines open persistent bidirectional streams (over
          WebSockets or WebRTC), buffer incoming LLM tokens only up to clause
          or punctuation boundaries (or 5–12 token prosody windows), and emit
          initial playable PCM/Opus audio packets within ~100–200 ms while
          downstream words continue arriving from the LLM.
        </p>
        <VoicePipeline />
      </section>
      <section>
        <h2
          id="speech-to-speech"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.4.2 Speech-to-speech models
        </h2>
        <p>
          End-to-end speech-to-speech transformers ingest discrete or continuous
          audio tokens and emit audio tokens directly inside a single forward
          model. This preserves acoustic cues (pitch, sarcasm, laughter, pacing)
          lost in ASR text transcripts and trims pipeline handoff latency—though
          teams often retain hybrid cascaded pipelines for mature tool calling,
          transcript logging, and predictable guardrails.
        </p>
      </section>
    </>
  ),

  "image-models": () => (
    <>
      <p>
        Image diffusion and flow-matching generators invert the LLM performance
        profile: rather than small-batch decode starving on HBM bandwidth,
        image models process thousands of visual tokens at every denoising pass
        and run heavily compute bound even for one single image.
      </p>
      <section>
        <h2
          id="image-kernels"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.5.1 Image generation kernel optimization
        </h2>
        <p>
          Compile the DiT backbone cleanly with <code>torch.compile</code>{" "}
          (mode <code>max-autotune</code> / CUDA graphs), run linear projections
          in native FP8 or{" "}
          <Term definition={defineTerm("NVFP4")}>NVFP4</Term> where perceptual
          quality holds, use FlashAttention-3 / SageAttention for spatial
          self-attention, and keep the VAE decode tiled or FP16-safe so tiny
          precision artifacts never distort crisp edges or skin textures.
        </p>
      </section>
      <section>
        <h2
          id="one-weird-trick"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.5.2 One weird trick for faster image generation
        </h2>
        <p>
          Kernel tuning shaves tens of percent off step time; reducing how many{" "}
          <Term definition={defineTerm("Iterative denoising (diffusion)")}>
            denoising steps
          </Term>{" "}
          you execute multiplies speed linearly. Distilled few-step checkpoints,
          consistency trajectories, step-caching / TeaCache feature reuse
          across intermediate steps, and distilled classifier-free guidance cut
          30-step latency down by 4×–8× with minimal fidelity impact.
        </p>
        <DiffusionSteps />
      </section>
    </>
  ),

  "video-models": () => (
    <>
      <p>
        Adding time turns a 4,000-token image latent into 50,000–120,000+ 3D
        spacetime tokens per 5-second clip. Because full attention cost scales
        quadratically with token count, naive single-GPU video generation takes
        several minutes per request.
      </p>
      <section>
        <h2
          id="video-attention"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.6.1 Attention optimization and quantization
        </h2>
        <p>
          Production video servers attack quadratic attention first: block-sparse
          3D / sliding-window spatial-temporal attention cuts wasted interactions
          between distant unrelated patches, low-bit attention (`SageAttention`)
          plus FP8/FP4 quantized DiT layers slash GEMM latency, and step feature
          caching skips redundant residual recomputation between smoothly
          evolving mid-trajectory timesteps.
        </p>
      </section>
      <section>
        <h2
          id="context-parallelism"
          className="scroll-mt-24 font-serif text-2xl font-medium"
        >
          6.6.2 Context parallelism
        </h2>
        <p>
          Because an entire video clip executes together inside one step, batch
          size 1 already saturates one GPU completely. Cutting wall-clock render
          time further requires splitting the long spacetime sequence itself
          across multiple GPUs via{" "}
          <Term definition={defineTerm("Context Parallelism (CP)")}>
            Context Parallelism (CP)
          </Term>{" "}
          (using Ring Attention or Ulysses head-parallel All-to-All communication
          over NVLink), turning a 90-second single-card clip into a ~12-second
          multi-GPU render.
        </p>
      </section>
    </>
  ),
};
