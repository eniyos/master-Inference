#!/usr/bin/env bash
set -euo pipefail

# Export responsive WebP variants for the footer Golden Gate Bridge illustration.
# Usage: bash scripts/export-footer-images.sh [SOURCE_PNG]
# Source should ideally be >= 4000px wide (e.g., Upscayl / Real-ESRGAN illustration 2x/4x).
# Smaller sources are never synthetically upscaled so thin ink linework stays sharp.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="$ROOT_DIR/public/assets"
DEFAULT_SRC="/Users/enjo/Downloads/49aacb6a-6d97-405c-8b04-b3ee1665c635.png"
SRC="${1:-$DEFAULT_SRC}"

if ! command -v cwebp >/dev/null 2>&1; then
  echo "Error: cwebp is required (brew install webp)." >&2
  exit 1
fi

if [ ! -f "$SRC" ]; then
  echo "Error: Source PNG not found: $SRC" >&2
  exit 1
fi

WIDTH="$(sips -g pixelWidth "$SRC" 2>/dev/null | awk '/pixelWidth/{print $2}')"
HEIGHT="$(sips -g pixelHeight "$SRC" 2>/dev/null | awk '/pixelHeight/{print $2}')"

if [ -z "$WIDTH" ] || [ -z "$HEIGHT" ]; then
  echo "Error: Could not read image dimensions from $SRC" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"

echo "Source: $SRC (${WIDTH}x${HEIGHT})"

# Mobile / 1x tier (~1085px wide)
if [ "$WIDTH" -gt 1085 ]; then
  cwebp -q 90 -alpha_q 100 -resize 1085 0 "$SRC" -o "$OUT_DIR/footer-1085.webp"
else
  cwebp -q 90 -alpha_q 100 "$SRC" -o "$OUT_DIR/footer-1085.webp"
fi

# Desktop 1x / high-res tier (up to 2170px, without upscaling smaller sources)
if [ "$WIDTH" -gt 2170 ]; then
  cwebp -near_lossless 80 -alpha_q 100 -resize 2170 0 "$SRC" -o "$OUT_DIR/footer-2170.webp"
else
  cwebp -near_lossless 80 -alpha_q 100 "$SRC" -o "$OUT_DIR/footer-2170.webp"
fi

# 2x Retina desktop tier (only generated when source is >= 4000px to avoid blurry upscaling)
if [ "$WIDTH" -ge 4000 ]; then
  if [ "$WIDTH" -gt 4340 ]; then
    cwebp -near_lossless 80 -alpha_q 100 -resize 4340 0 "$SRC" -o "$OUT_DIR/footer-4340.webp"
  else
    cwebp -near_lossless 80 -alpha_q 100 "$SRC" -o "$OUT_DIR/footer-4340.webp"
  fi
else
  rm -f "$OUT_DIR/footer-4340.webp"
  echo "Note: Skipped footer-4340.webp because source width (${WIDTH}px) < 4000px."
fi

ls -lh "$OUT_DIR"/footer-*.webp
