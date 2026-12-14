import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Master Inference",
    short_name: "Master Inference",
    description:
      "An interactive guide to inference engineering: how generative AI models are served in production.",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0c09",
    theme_color: "#ff6900",
  };
}
