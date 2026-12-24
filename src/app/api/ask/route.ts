import { NextResponse } from "next/server";
import {
  AI_PROVIDER_PRESETS,
  type AskClientConfig,
  type ResolvedBackend,
  buildChatCompletionsUrl,
  resolveServerEnvBackend,
  validateEndpointUrl,
} from "@/lib/ai-providers";
import { retrieveBookContext } from "@/lib/ask-context";
import { resolveSafeEndpoint } from "@/lib/endpoint-guard";
import { postJsonPinned } from "@/lib/pinned-fetch";
import { callerIdentity, rateLimit } from "@/lib/rate-limit";
import { SITE_URL } from "@/lib/site";

const MAX_QUESTION_CHARS = 2000;
const UNTRUSTED_CAPACITY = 60;
const UPSTREAM_TIMEOUT_MS = 30_000;

interface HistoryTurn {
  role: "user" | "assistant";
  content: string;
}

interface AskRequestBody {
  question?: string;
  pathname?: string;
  history?: HistoryTurn[];
  stream?: boolean;
  config?: Partial<AskClientConfig>;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateAskRequestBody(
  raw: unknown
): { body?: AskRequestBody; error?: string } {
  if (!isPlainObject(raw)) {
    return { error: "Request body must be a JSON object." };
  }

  const { question, pathname, history, stream, config } = raw;

  if (question !== undefined && typeof question !== "string") {
    return { error: "`question` must be a string." };
  }
  if (pathname !== undefined && typeof pathname !== "string") {
    return { error: "`pathname` must be a string." };
  }
  if (stream !== undefined && typeof stream !== "boolean") {
    return { error: "`stream` must be a boolean." };
  }
  if (history !== undefined) {
    if (!Array.isArray(history)) {
      return { error: "`history` must be an array of { role, content } turns." };
    }
    for (const turn of history) {
      if (!isPlainObject(turn)) {
        return { error: "Each history entry must be an object with role and content." };
      }
      if (turn.role !== "user" && turn.role !== "assistant") {
        return { error: "`history.role` must be `user` or `assistant`." };
      }
      if (typeof turn.content !== "string") {
        return { error: "`history.content` must be a string." };
      }
    }
  }
  if (config !== undefined) {
    if (!isPlainObject(config)) {
      return { error: "`config` must be an object." };
    }
    for (const key of ["provider", "baseUrl", "model", "apiKey"] as const) {
      if (config[key] !== undefined && typeof config[key] !== "string") {
        return { error: `\`config.${key}\` must be a string.` };
      }
    }
  }

  return {
    body: {
      question: question as string | undefined,
      pathname: pathname as string | undefined,
      stream: stream as boolean | undefined,
      history: history as HistoryTurn[] | undefined,
      config: config as Partial<AskClientConfig> | undefined,
    },
  };
}

function resolveEffectiveBackend(
  clientConfig?: Partial<AskClientConfig>
): { backend: ResolvedBackend; error?: string } {
  const providerId = clientConfig?.provider ?? "auto";
  if (!clientConfig || providerId === "auto") {
    return { backend: resolveServerEnvBackend() };
  }

  const preset = AI_PROVIDER_PRESETS.find((p) => p.id === providerId);
  const rawBaseUrl = (clientConfig.baseUrl ?? preset?.baseUrl ?? "").trim();
  const validBaseUrl = validateEndpointUrl(rawBaseUrl);

  if (!validBaseUrl) {
    return {
      backend: resolveServerEnvBackend(),
      error: "Invalid endpoint URL. Expected an http:// or https:// base URL.",
    };
  }

  const model =
    (clientConfig.model ?? "").trim() ||
    preset?.defaultModel ||
    "Qwen/Qwen2.5-7B-Instruct";
  const apiKey = (clientConfig.apiKey ?? "").trim() || undefined;

  return {
    backend: {
      kind: "openai-compatible",
      providerLabel: preset?.label ?? "OpenAI-compatible",
      baseUrl: validBaseUrl,
      model,
      apiKey,
    },
  };
}

function buildMessages(
  systemPrompt: string,
  history: HistoryTurn[],
  question: string
) {
  const safeHistory = history
    .filter(
      (h) =>
        (h.role === "user" || h.role === "assistant") &&
        typeof h.content === "string" &&
        h.content.trim().length > 0
    )
    .slice(-8)
    .map((h) => ({ role: h.role, content: h.content.slice(0, 4000) }));

  return [
    { role: "system" as const, content: systemPrompt },
    ...safeHistory,
    { role: "user" as const, content: question },
  ];
}

async function callUpstreamChat(
  backend: ResolvedBackend,
  messages: Array<{ role: string; content: string }>,
  stream: boolean,
  signal: AbortSignal,
  pinnedAddresses?: string[]
) {
  const endpoint = buildChatCompletionsUrl(backend.baseUrl ?? "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (backend.apiKey) {
    headers.Authorization = `Bearer ${backend.apiKey}`;
  }
  if (endpoint.includes("openrouter.ai")) {
    headers["HTTP-Referer"] = SITE_URL;
    headers["X-Title"] = "Master Inference";
  }

  const payload = JSON.stringify({
    model: backend.model,
    messages,
    temperature: 0.3,
    max_tokens: 900,
    stream,
  });

  if (pinnedAddresses && pinnedAddresses.length > 0) {
    return postJsonPinned({ url: endpoint, addresses: pinnedAddresses, headers, body: payload, signal });
  }

  return fetch(endpoint, {
    method: "POST",
    headers,
    redirect: "manual",
    body: payload,
    signal: AbortSignal.any([signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]),
  });
}

function sseEncode(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(
    `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  );
}

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    const message = "Request body must be valid JSON.";
    return NextResponse.json({ error: message, answer: message }, { status: 400 });
  }

  const parsed = validateAskRequestBody(raw);
  if (!parsed.body) {
    return NextResponse.json(
      { error: parsed.error, answer: parsed.error },
      { status: 400 }
    );
  }

  const body = parsed.body;
  const question = (body.question ?? "").trim();

  if (!question) {
    return NextResponse.json(
      { answer: "Ask any question about inference engineering or the book chapters." },
      { status: 400 }
    );
  }

  if (question.length > MAX_QUESTION_CHARS) {
    return NextResponse.json(
      {
        error: `Questions are limited to ${MAX_QUESTION_CHARS} characters.`,
        answer: `Questions are limited to ${MAX_QUESTION_CHARS} characters.`,
      },
      { status: 400 }
    );
  }

  const wantsStream =
    body.stream === true ||
    req.headers.get("accept")?.includes("text/event-stream") === true;

  const { reads, systemPrompt, fallbackAnswer } = retrieveBookContext(
    question,
    body.pathname
  );

  const { backend, error: configError } = resolveEffectiveBackend(body.config);
  if (configError) {
    return NextResponse.json({ error: configError, answer: configError }, { status: 400 });
  }

  const explicitOverride =
    body.config?.provider !== undefined && body.config.provider !== "auto";
  let pinnedAddresses: string[] | undefined;
  if (explicitOverride && backend.kind === "openai-compatible") {
    const safeUrl = await resolveSafeEndpoint(backend.baseUrl ?? "");
    if (!safeUrl) {
      return NextResponse.json(
        {
          error:
            "That endpoint is not reachable from this server. Use a public http(s) URL, or set AI_ALLOW_LOCAL_HOSTS when self-hosting a local model server.",
          answer:
            "That endpoint is not reachable from this server. Use a public http(s) URL, or set AI_ALLOW_LOCAL_HOSTS when self-hosting a local model server.",
        },
        { status: 400 }
      );
    }
    pinnedAddresses = safeUrl.addresses;
  }

  // Only provider-backed answers cost anything, so the built-in RAG path is
  // never throttled and a shared bucket cannot lock plain questions out.
  if (backend.kind === "openai-compatible") {
    const identity = callerIdentity(req);
    const limit = rateLimit(
      identity.key,
      identity.trusted
        ? {}
        : { capacity: UNTRUSTED_CAPACITY, refillPerSecond: UNTRUSTED_CAPACITY / 60 }
    );
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: "Too many questions at once. Try again in a moment.",
          answer: "Too many questions at once. Try again in a moment.",
        },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
      );
    }
  }

  const chatMessages = buildMessages(systemPrompt, body.history ?? [], question);

  // Non-streaming JSON mode (REST API / OpenAPI callers)
  if (!wantsStream) {
    if (backend.kind === "openai-compatible") {
      try {
        const upstream = await callUpstreamChat(
          backend,
          chatMessages,
          false,
          req.signal,
          pinnedAddresses
        );
        if (upstream.ok) {
          const json = (await upstream.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = json.choices?.[0]?.message?.content?.trim();
          if (content) {
            return NextResponse.json({
              answer: content,
              reads,
              provider: backend.providerLabel,
              model: backend.model,
            });
          }
          if (explicitOverride) {
            const message = `Upstream API (${backend.providerLabel}) returned an empty response. Check the model name and API key, then try again.`;
            return NextResponse.json(
              { error: message, answer: message },
              { status: 502 }
            );
          }
        } else {
          await upstream.body?.cancel().catch(() => {});
          console.warn(
            `ask: ${backend.providerLabel} responded ${upstream.status} ${upstream.statusText}`
          );
          if (explicitOverride) {
            const message = `Upstream API (${backend.providerLabel}) returned ${upstream.status}. Check the model name and API key, then try again.`;
            return NextResponse.json(
              { error: message, answer: message },
              { status: 502 }
            );
          }
        }
      } catch {
        if (explicitOverride) {
          const message = `Could not reach ${backend.baseUrl} (${backend.providerLabel}). Check that the server is running and CORS/keys are configured.`;
          return NextResponse.json(
            { error: message, answer: message },
            { status: 502 }
          );
        }
        // Fall through to RAG when env-configured server is unreachable
      }
    }

    return NextResponse.json({
      answer: fallbackAnswer,
      reads,
      provider: "Guide RAG",
      model: "master-inference-index",
    });
  }

  // Streaming SSE mode (AskAiDrawer UI)
  const stream = new ReadableStream({
    async start(controller) {
      let currentProvider = backend.providerLabel;
      let currentModel = backend.model;
      let readsSent = false;

      const emitReads = () => {
        if (readsSent) return;
        readsSent = true;
        controller.enqueue(
          sseEncode("reads", {
            reads,
            provider: currentProvider,
            model: currentModel,
          })
        );
      };

      const emitFallback = async () => {
        currentProvider = "Guide RAG";
        currentModel = "master-inference-index";
        emitReads();
        if (!req.signal.aborted) {
          controller.enqueue(sseEncode("delta", { text: fallbackAnswer }));
        }
        controller.enqueue(sseEncode("done", {}));
        controller.close();
      };

      if (backend.kind !== "openai-compatible") {
        await emitFallback();
        return;
      }

      try {
        const upstream = await callUpstreamChat(
          backend,
          chatMessages,
          true,
          req.signal,
          pinnedAddresses
        );

        if (!upstream.ok || !upstream.body) {
          await upstream.body?.cancel().catch(() => {});
          console.warn(
            `ask: ${backend.providerLabel} responded ${upstream.status} ${upstream.statusText}`
          );
          if (explicitOverride) {
            controller.enqueue(
              sseEncode("error", {
                message: `Upstream API (${backend.providerLabel}) returned ${upstream.status}. Check the model name and API key, then try again.`,
              })
            );
            controller.close();
            return;
          }
          await emitFallback();
          return;
        }

        emitReads();

        const reader = upstream.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let emittedAny = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload) as {
                choices?: Array<{
                  delta?: { content?: string };
                  message?: { content?: string };
                }>;
              };
              const delta =
                parsed.choices?.[0]?.delta?.content ??
                parsed.choices?.[0]?.message?.content;
              if (delta) {
                emittedAny = true;
                controller.enqueue(sseEncode("delta", { text: delta }));
              }
            } catch {
              // Ignore malformed partial JSON frames
            }
          }
        }

        if (!emittedAny) {
          await emitFallback();
          return;
        }

        controller.enqueue(sseEncode("done", {}));
        controller.close();
      } catch (err) {
        if ((err as Error).name === "AbortError") {
          controller.close();
          return;
        }
        if (explicitOverride) {
          controller.enqueue(
            sseEncode("error", {
              message: `Could not reach ${backend.baseUrl} (${backend.providerLabel}). Check that the server is running and CORS/keys are configured.`,
            })
          );
          controller.close();
          return;
        }
        await emitFallback();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
