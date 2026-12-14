import { NextResponse } from "next/server";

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
                    question: { type: "string" },
                    pathname: { type: "string" },
                    stream: { type: "boolean" },
                    history: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          role: { type: "string", enum: ["user", "assistant"] },
                          content: { type: "string" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Synthesized answer (JSON or SSE stream) and referenced pages",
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
              },
            },
          },
        },
      },
      "/api/mcp": {
        post: {
          summary: "JSON-RPC 2.0 Model Context Protocol endpoint",
          responses: {
            "200": { description: "MCP JSON-RPC response" },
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
