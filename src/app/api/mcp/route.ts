import { NextResponse } from "next/server";
import { CURRICULUM, sectionHref } from "@/lib/curriculum";
import { GLOSSARY } from "@/lib/glossary";

const TOOLS = [
  {
    name: "list_chapters",
    description: "List all chapters, appendices, and sections in Master Inference.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "search_glossary",
    description: "Search the 213-term inference engineering glossary.",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: { type: "string", description: "Term or keyword to match" },
      },
    },
  },
];

interface JsonRpcBody {
  id?: string | number | null;
  method?: unknown;
  params?: unknown;
}

export function GET() {
  return NextResponse.json({
    name: "master-inference-mcp",
    version: "1.0.0",
    protocol: "jsonrpc-2.0",
    tools: TOOLS,
  });
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Invalid JSON-RPC payload" },
      },
      { status: 400 }
    );
  }

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32600, message: "Invalid Request" },
      },
      { status: 200 }
    );
  }

  const body = raw as JsonRpcBody;
  const hasId =
    Object.prototype.hasOwnProperty.call(body, "id") && body.id !== undefined;
  const id = hasId ? (body.id ?? null) : null;

  // JSON-RPC notifications carry no id and expect HTTP 202 with an empty body.
  if (!hasId) {
    return new Response(null, { status: 202 });
  }

  const method = typeof body.method === "string" ? body.method : null;
  if (!method) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32600, message: "Invalid Request" },
      },
      { status: 200 }
    );
  }

  if (method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "master-inference-mcp", version: "1.0.0" },
      },
    });
  }

  if (method === "ping" || method === "notifications/initialized") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: {},
    });
  }

  if (method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id,
      result: { tools: TOOLS },
    });
  }

  if (method === "tools/call") {
    const params =
      typeof body.params === "object" && body.params !== null
        ? (body.params as { name?: unknown; arguments?: unknown })
        : {};
    const toolName = params.name;
    const args =
      typeof params.arguments === "object" && params.arguments !== null
        ? (params.arguments as Record<string, unknown>)
        : {};

    if (toolName === "list_chapters") {
      const summary = CURRICULUM.map((ch) => ({
        slug: ch.slug,
        kind: ch.kind,
        number: ch.number,
        title: ch.title,
        tagline: ch.tagline,
        sections: ch.sections.map((s) => ({
          id: s.id,
          number: s.number,
          title: s.title,
          href:
            ch.kind === "chapter"
              ? sectionHref(ch.slug, s.id)
              : `/chapters/${ch.slug}#${s.id}`,
        })),
      }));
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
        },
      });
    }

    if (toolName === "search_glossary") {
      const q = String(args.query ?? "")
        .trim()
        .toLowerCase();
      const matches = GLOSSARY.filter(
        (entry) =>
          entry.term.toLowerCase().includes(q) ||
          entry.definition.toLowerCase().includes(q)
      ).slice(0, 15);
      return NextResponse.json({
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(matches, null, 2) }],
        },
      });
    }
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: "Method or tool not found" },
  });
}
