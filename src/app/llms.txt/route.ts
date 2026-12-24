import { CURRICULUM, sectionHref } from "@/lib/curriculum";
import { GLOSSARY } from "@/lib/glossary";

export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    "# Master Inference",
    "",
    "> Inference engineering, explained interactively. Interactive handbook covering generative model serving across runtime layers, hardware, software engines, optimization techniques, modalities, and production operations.",
    "",
    "## Chapters",
    "",
  ];

  for (const ch of CURRICULUM) {
    if (ch.kind === "chapter") {
      lines.push(
        `- [Chapter ${ch.number}: ${ch.title}](/chapters/${ch.slug}): ${ch.tagline} (pp. ${ch.pages[0]}–${ch.pages[1]})`
      );
      for (const sec of ch.sections) {
        lines.push(
          `  - [${sec.number} ${sec.title}](${sectionHref(ch.slug, sec.id)})`
        );
      }
    } else {
      lines.push(
        `- [Appendix: ${ch.title}](/chapters/${ch.slug}): ${ch.tagline}`
      );
    }
  }

  lines.push(
    "",
    "## Reference",
    "",
    `- [Glossary](/chapters/glossary): ${GLOSSARY.length} searchable inference engineering definitions`,
    "- [Further reading](/chapters/reading): Primary papers and references",
    "- [OpenAPI spec](/openapi.json)",
    "- [MCP endpoint](/api/mcp)"
  );

  return new Response(lines.join("\n") + "\n", {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
