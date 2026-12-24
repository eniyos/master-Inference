import { NextResponse } from "next/server";

export const dynamic = "force-static";

const errorSchema = {
  type: "object",
  properties: {
    error: { type: "string" },
    answer: { type: "string" },
  },
};

const jsonRpcErrorSchema = {
  type: "object",
  properties: {
    jsonrpc: { type: "string" },
    id: { oneOf: [{ type: "string" }, { type: "number" }, { type: "null" }] },
    error: {
      type: "object",
      properties: {
        code: { type: "integer" },
        message: { type: "string" },
      },
    },
  },
};

export function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Master Inference API",
      version: "1.0.0",
      description:
        "Interactive API for Master Inference: curriculum navigation, 213-term glossary lookup, and OpenAI-compatible Ask AI / RAG streaming.",
    },
    paths: {
      "/api/ask": {
        post: {
          summary:
            "Query the Master Inference curriculum via an open-source OpenAI-compatible AI API or built-in RAG",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["question"],
                  properties: {
                    question: {
                      type: "string",
                      description:
                        "Question about inference engineering (empty or longer than 2000 characters returns 400).",
                    },
                    pathname: {
                      type: "string",
                      description: "Current page path, used to prioritize book context.",
                    },
                    stream: {
                      type: "boolean",
                      description:
                        "Return a text/event-stream response (reads, delta, done or error events) instead of JSON.",
                    },
                    history: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["role", "content"],
                        properties: {
                          role: { type: "string", enum: ["user", "assistant"] },
                          content: { type: "string" },
                        },
                      },
                    },
                    config: {
                      type: "object",
                      description:
                        "Per-request provider override. When provider is omitted or \"auto\", the server falls back to its configured provider or built-in Guide RAG. A client-chosen provider is SSRF-checked and its failures return 502 in non-streaming mode.",
                      properties: {
                        provider: {
                          type: "string",
                          description:
                            "Provider preset id (auto, ollama, vllm, sglang, lmstudio, huggingface, groq, openrouter, custom).",
                        },
                        baseUrl: { type: "string" },
                        model: { type: "string" },
                        apiKey: { type: "string" },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description:
                "Synthesized answer (JSON or SSE stream) and referenced pages. If no provider override is selected and the server-configured upstream is unreachable, the route falls back to built-in Guide RAG.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      answer: { type: "string" },
                      provider: { type: "string" },
                      model: { type: "string" },
                      reads: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            tool: { type: "string" },
                            path: { type: ["string", "null"] },
                          },
                        },
                      },
                    },
                  },
                },
                "text/event-stream": {
                  schema: {
                    type: "string",
                    description:
                      "SSE stream of reads, delta, done, or error events.",
                  },
                },
              },
            },
            "400": {
              description:
                "Invalid request payload, invalid endpoint URL, or blocked endpoint",
              content: { "application/json": { schema: errorSchema } },
            },
            "429": {
              description:
                "Rate limit exceeded for provider-backed answers (not applied to built-in RAG)",
              headers: {
                "Retry-After": {
                  schema: { type: "integer" },
                  description: "Seconds until the next request is allowed.",
                },
              },
              content: { "application/json": { schema: errorSchema } },
            },
            "502": {
              description:
                "The explicitly selected provider failed, was unreachable, or returned an unusable response (non-streaming mode)",
              content: { "application/json": { schema: errorSchema } },
            },
          },
        },
      },
      "/api/mcp": {
        get: {
          summary: "MCP endpoint manifest and tool list",
          responses: {
            "200": {
              description: "Server metadata and available MCP tools",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      version: { type: "string" },
                      protocol: { type: "string" },
                      tools: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            name: { type: "string" },
                            description: { type: "string" },
                            inputSchema: { type: "object" },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        post: {
          summary: "JSON-RPC 2.0 Model Context Protocol endpoint",
          description:
            "Supports initialize, ping, notifications/initialized, tools/list, and tools/call. Requests without an id are JSON-RPC notifications and receive HTTP 202 with an empty body. Valid JSON-RPC requests that fail (unknown method or tool) return a JSON-RPC error with HTTP 200; only malformed JSON returns HTTP 400.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["jsonrpc", "method"],
                  properties: {
                    jsonrpc: { type: "string", enum: ["2.0"] },
                    id: {
                      oneOf: [{ type: "string" }, { type: "number" }],
                      description: "Omit for notifications (HTTP 202, empty body).",
                    },
                    method: {
                      type: "string",
                      description:
                        "initialize, ping, notifications/initialized, tools/list, or tools/call",
                    },
                    params: {
                      type: "object",
                      properties: {
                        name: { type: "string" },
                        arguments: { type: "object" },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "JSON-RPC response containing result or error",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    required: ["jsonrpc"],
                    properties: {
                      jsonrpc: { type: "string" },
                      id: {
                        oneOf: [
                          { type: "string" },
                          { type: "number" },
                          { type: "null" },
                        ],
                      },
                      result: {},
                      error: {
                        type: "object",
                        properties: {
                          code: { type: "integer" },
                          message: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
            "202": {
              description: "JSON-RPC notification accepted; empty body",
            },
            "400": {
              description: "Malformed JSON body",
              content: {
                "application/json": { schema: jsonRpcErrorSchema },
              },
            },
          },
        },
      },
      "/llms.txt": {
        get: {
          summary: "Markdown index for language models",
          responses: {
            "200": { description: "Plaintext curriculum outline" },
          },
        },
      },
    },
  });
}
