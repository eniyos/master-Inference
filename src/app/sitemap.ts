import type { MetadataRoute } from "next";
import { CURRICULUM, sectionHref } from "@/lib/curriculum";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = SITE_URL;
  const routes: string[] = [
    "/",
    "/chapters",
    "/developers",
    "/about",
    "/privacy",
  ];

  for (const ch of CURRICULUM) {
    routes.push(`/chapters/${ch.slug}`);
    if (ch.kind === "chapter") {
      for (const sec of ch.sections) {
        routes.push(sectionHref(ch.slug, sec.id));
      }
    }
  }

  return routes.map((path) => ({
    url: `${base}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : path.split("/").length === 3 ? 0.8 : 0.7,
  }));
}
