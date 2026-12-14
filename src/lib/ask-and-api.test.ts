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
