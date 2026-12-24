import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/ask/route";
import { postJsonPinned } from "@/lib/pinned-fetch";
import { resetRateLimits } from "@/lib/rate-limit";

vi.mock("@/lib/pinned-fetch", () => ({
  postJsonPinned: vi.fn(),
}));

const pinnedMock = vi.mocked(postJsonPinned);

const ENV_KEYS = [
  "AI_BASE_URL",
  "AI_API_KEY",
  "AI_MODEL",
  "AI_PROVIDER",
  "OLLAMA_HOST",
  "OLLAMA_MODEL",
  "HF_TOKEN",
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
  "OPENAI_BASE_URL",
  "OPENAI_MODEL",
  "OPENAI_API_KEY",
  "AI_ALLOW_LOCAL_HOSTS",
  "AI_TRUSTED_PROXY_HOPS",
];
const savedEnv = new Map<string, string | undefined>();

beforeEach(() => {
  for (const key of ENV_KEYS) {
    savedEnv.set(key, process.env[key]);
    delete process.env[key];
  }
  resetRateLimits();
  pinnedMock.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of ENV_KEYS) {
    const value = savedEnv.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  savedEnv.clear();
});

function post(
  body: string,
  headers: Record<string, string> = {}
): Promise<Response> {
  return POST(
    new Request("http://localhost/api/ask", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
    })
  );
}

const upstreamOk = (content: string, status = 200) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status,
    headers: { "content-type": "application/json" },
  });

describe("POST /api/ask validation", () => {
  const malformedPayloads: Array<[string, string]> = [
    ["null body", "null"],
    ["array body", "[]"],
    ["non-string question", JSON.stringify({ question: 123 })],
    ["null config", JSON.stringify({ question: "hi", config: null })],
    ["non-array history", JSON.stringify({ question: "hi", history: "nope" })],
    ["null history entry", JSON.stringify({ question: "hi", history: [null] })],
    ["non-string pathname", JSON.stringify({ question: "hi", pathname: 123 })],
    [
      "non-string baseUrl",
      JSON.stringify({
        question: "hi",
        config: { provider: "custom", baseUrl: 123 },
      }),
    ],
    [
      "non-string model",
      JSON.stringify({
        question: "hi",
        config: {
          provider: "custom",
          baseUrl: "https://example.com/v1",
          model: 123,
        },
      }),
    ],
    ["non-string provider", JSON.stringify({ question: "hi", config: { provider: 7 } })],
    [
      "invalid history role",
      JSON.stringify({
        question: "hi",
        history: [{ role: "system", content: "hi" }],
      }),
    ],
    [
      "non-string history content",
      JSON.stringify({
        question: "hi",
        history: [{ role: "user", content: 42 }],
      }),
    ],
    ["non-boolean stream", JSON.stringify({ question: "hi", stream: "yes" })],
  ];

  for (const [label, body] of malformedPayloads) {
    it(`returns 400 with the error shape for ${label}`, async () => {
      const res = await post(body);
      expect(res.status).toBe(400);
      const json = (await res.json()) as { error: string; answer: string };
      expect(typeof json.error).toBe("string");
      expect(json.error.length).toBeGreaterThan(0);
      expect(json.answer).toBe(json.error);
    });
  }

  it("returns 400 for malformed JSON, empty questions, and overlong questions", async () => {
    expect((await post("not json")).status).toBe(400);
    expect((await post("{}")).status).toBe(400);
    expect((await post(JSON.stringify({ question: "" }))).status).toBe(400);
    expect(
      (await post(JSON.stringify({ question: "x".repeat(2001) }))).status
    ).toBe(400);
  });

  it("returns 400 for blocked client-chosen endpoints", async () => {
    const res = await post(
      JSON.stringify({
        question: "hi",
        config: { provider: "custom", baseUrl: "http://127.0.0.1:11434/v1" },
      })
    );
    expect(res.status).toBe(400);
    expect(pinnedMock).not.toHaveBeenCalled();
  });
});

describe("POST /api/ask behavior", () => {
  it("returns 200 built-in RAG for a benign question", async () => {
    const res = await post(JSON.stringify({ question: "What is TTFT?" }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      answer: string;
      provider: string;
      model: string;
      reads: unknown[];
    };
    expect(json.provider).toBe("Guide RAG");
    expect(json.model).toBe("master-inference-index");
    expect(json.answer.length).toBeGreaterThan(0);
    expect(json.reads.length).toBeGreaterThan(0);
  });

  it("streams reads, delta, and done once for built-in RAG", async () => {
    const res = await post(
      JSON.stringify({ question: "What is TTFT?", stream: true })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const text = await res.text();
    expect(text.match(/event: reads/g)?.length).toBe(1);
    expect(text).toContain("event: delta");
    expect(text).toContain("event: done");
  });

  it("falls back to Guide RAG when the env-configured upstream is unreachable", async () => {
    process.env.AI_BASE_URL = "http://127.0.0.1:9/v1";
    const fetchMock = vi
      .fn()
      .mockRejectedValue(new Error("connect ECONNREFUSED"));
    vi.stubGlobal("fetch", fetchMock);

    const res = await post(JSON.stringify({ question: "What is TTFT?" }));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { provider: string };
    expect(json.provider).toBe("Guide RAG");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("returns 502 JSON when an explicitly selected provider is unreachable", async () => {
    pinnedMock.mockRejectedValue(new Error("unreachable"));
    const res = await post(
      JSON.stringify({
        question: "hi",
        config: {
          provider: "custom",
          baseUrl: "http://8.8.8.8/v1",
          model: "test-model",
        },
      })
    );
    expect(res.status).toBe(502);
    const json = (await res.json()) as { error: string; answer: string };
    expect(json.error).toContain("Could not reach");
    expect(json.answer).toBe(json.error);
  });

  it("returns 502 JSON when an explicitly selected provider returns an error", async () => {
    pinnedMock.mockResolvedValue(new Response("nope", { status: 401 }));
    const res = await post(
      JSON.stringify({
        question: "hi",
        config: {
          provider: "custom",
          baseUrl: "http://8.8.8.8/v1",
          model: "test-model",
        },
      })
    );
    expect(res.status).toBe(502);
    const json = (await res.json()) as { error: string; answer: string };
    expect(json.error).toContain("401");
    expect(json.answer).toBe(json.error);
  });

  it("returns the upstream answer for an explicitly selected provider", async () => {
    pinnedMock.mockResolvedValue(upstreamOk("Upstream answer"));
    const res = await post(
      JSON.stringify({
        question: "hi",
        config: {
          provider: "custom",
          baseUrl: "http://8.8.8.8/v1",
          model: "test-model",
        },
      })
    );
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      answer: string;
      provider: string;
      model: string;
    };
    expect(json.answer).toBe("Upstream answer");
    expect(json.provider).toBe("Custom OpenAI-compatible");
    expect(json.model).toBe("test-model");
  });

  it("does not duplicate reads when an empty upstream stream falls back", async () => {
    process.env.AI_BASE_URL = "http://127.0.0.1:9/v1";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("", {
          status: 200,
          headers: { "content-type": "text/event-stream" },
        })
      )
    );
    const res = await post(
      JSON.stringify({ question: "What is TTFT?", stream: true })
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text.match(/event: reads/g)?.length).toBe(1);
    expect(text).toContain("event: delta");
    expect(text).toContain("event: done");
    expect(text).not.toContain("event: error");
  });

  it("rate-limits provider-backed answers per caller when proxy hops are trusted", async () => {
    process.env.AI_BASE_URL = "http://127.0.0.1:9/v1";
    process.env.AI_TRUSTED_PROXY_HOPS = "1";
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation(() => Promise.resolve(upstreamOk("ok")))
    );
    const headers = { "x-forwarded-for": "203.0.113.7" };
    const body = JSON.stringify({ question: "What is TTFT?" });
    for (let i = 0; i < 12; i += 1) {
      const res = await post(body, headers);
      expect(res.status).toBe(200);
    }
    const limited = await post(body, headers);
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBeTruthy();
    const json = (await limited.json()) as { error: string };
    expect(json.error).toContain("Too many questions");
  });
});
