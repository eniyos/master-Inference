import { describe, expect, it } from "vitest";
import { retrieveBookContext } from "@/lib/ask-context";
import { GET, POST } from "@/app/api/mcp/route";
import { buildChatCompletionsUrl, validateEndpointUrl } from "@/lib/ai-providers";

describe("retrieveBookContext", () => {
  it("returns reads, a system prompt, and a fallback answer", () => {
    const result = retrieveBookContext("what is a kv cache", undefined);
    expect(result.reads.length).toBeGreaterThan(0);
    expect(result.systemPrompt.length).toBeGreaterThan(0);
    expect(result.fallbackAnswer.length).toBeGreaterThan(0);
  });

  it("stays usable for an unrelated question", () => {
    const result = retrieveBookContext("zzz nonsense query", "/chapters");
    expect(result.fallbackAnswer.length).toBeGreaterThan(0);
  });
});

describe("mcp route", () => {
  it("lists its tools over GET", async () => {
    const res = await GET();
    const body = (await res.json()) as { name: string; tools: Array<{ name: string }> };
    expect(body.name).toBe("master-inference-mcp");
    expect(body.tools.map((t) => t.name)).toContain("search_glossary");
  });

  it("answers initialize over JSON-RPC POST", async () => {
    const res = await POST(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: 1, method: "initialize" }),
      })
    );
    const body = (await res.json()) as {
      jsonrpc: string;
      id: number;
      result: { serverInfo: { name: string } };
    };
    expect(body.jsonrpc).toBe("2.0");
    expect(body.id).toBe(1);
    expect(body.result.serverInfo.name).toBe("master-inference-mcp");
  });

  it("accepts notifications with no id as HTTP 202 with an empty body", async () => {
    for (const method of ["notifications/initialized", "ping"]) {
      const res = await POST(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", method }),
        })
      );
      expect(res.status, method).toBe(202);
      expect(await res.text()).toBe("");
    }
  });

  it("answers ping requests with an empty result", async () => {
    const res = await POST(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: 2, method: "ping" }),
      })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      jsonrpc: string;
      id: number;
      result: Record<string, never>;
    };
    expect(body).toEqual({ jsonrpc: "2.0", id: 2, result: {} });
  });

  it("returns JSON-RPC errors with HTTP 200 for unknown methods and tools", async () => {
    for (const payload of [
      { id: 3, method: "no/such/method" },
      { id: 4, method: "tools/call", params: { name: "no_such_tool", arguments: {} } },
    ]) {
      const res = await POST(
        new Request("http://localhost/api/mcp", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        })
      );
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        id: number;
        error: { code: number; message: string };
      };
      expect(body.id).toBe(payload.id);
      expect(body.error.code).toBe(-32601);
    }
  });

  it("keeps HTTP 400 for malformed JSON", async () => {
    const res = await POST(
      new Request("http://localhost/api/mcp", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "not json",
      })
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as {
      id: null;
      error: { code: number };
    };
    expect(body.id).toBeNull();
    expect(body.error.code).toBe(-32700);
  });
});

describe("provider helpers", () => {
  it("normalizes a base URL into a chat completions endpoint", () => {
    expect(buildChatCompletionsUrl("http://localhost:11434/v1")).toBe(
      "http://localhost:11434/v1/chat/completions"
    );
    expect(buildChatCompletionsUrl("https://api.example.com/")).toBe(
      "https://api.example.com/v1/chat/completions"
    );
  });

  it("rejects non-http and metadata URLs in the client-side check", () => {
    expect(validateEndpointUrl("ftp://example.com")).toBeNull();
    expect(validateEndpointUrl("http://169.254.169.254")).toBeNull();
    expect(validateEndpointUrl("https://api.groq.com/openai/v1")).toBe(
      "https://api.groq.com/openai/v1"
    );
  });
});
