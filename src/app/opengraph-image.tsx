import { ImageResponse } from "next/og";
import { SITE_URL } from "@/lib/site";

export const alt =
  "Master Inference — an interactive guide to inference engineering";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#0a0b09",
          color: "#f4f4f0",
          padding: "72px 80px",
        }}
      >
        <div
          style={{
            fontSize: 22,
            letterSpacing: 4,
            textTransform: "uppercase",
            color: "#b9b9a6",
          }}
        >
          Master Inference
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              fontSize: 82,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 900,
            }}
          >
            Inference engineering, explained interactively
          </div>
          <div style={{ fontSize: 30, color: "#b9b9a6", maxWidth: 860 }}>
            Attention kernels, KV cache, serving engines, and multi-cloud
            capacity — with simulations you can drive.
          </div>
        </div>
        <div style={{ display: "flex", gap: 20, fontSize: 24, color: "#8fa88a" }}>
          <span>{SITE_URL.replace(/^https?:\/\//, "")}</span>
          <span>·</span>
          <span>213-term glossary</span>
        </div>
      </div>
    ),
    size
  );
}
