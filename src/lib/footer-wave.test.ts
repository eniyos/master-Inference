import { describe, expect, it } from "vitest";
import {
  ACCENT_SOFTENING,
  BAYER_8X8,
  bayerAt,
  parseCssColor,
  softenColor,
  stippleValue,
  toByteChannels,
  type Rgb,
} from "@/lib/footer-wave";

const bytes = (color: Rgb | null) => (color ? toByteChannels(color) : null);

describe("parseCssColor", () => {
  it("reads the site's lab() tokens back to their hex values", () => {
    // globals.css light: --background lab(97.8761% -0.5367 2.5107) = #faf9f4
    expect(bytes(parseCssColor("lab(97.8761% -0.5367 2.5107)"))).toEqual([249, 249, 244]);
    // globals.css dark: --background lab(2.9630% -0.4207 1.1450) = #0b0b08
    expect(bytes(parseCssColor("lab(2.9630% -0.4207 1.1450)"))).toEqual([11, 11, 8]);
    // globals.css light: --accent-text lab(46.0155% 49.6301 53.9566) = #c2410c
    const accent = bytes(parseCssColor("lab(46.0155% 49.6301 53.9566)"));
    expect(accent?.[0]).toBeCloseTo(0xc2, -1);
    expect(accent?.[1]).toBeCloseTo(0x41, -1);
    expect(accent?.[2]).toBeCloseTo(0x0c, -1);
  });

  it("handles lab() without a percentage on lightness and with alpha", () => {
    expect(bytes(parseCssColor("lab(100 0 0)"))).toEqual([255, 255, 255]);
    expect(bytes(parseCssColor("lab(0% 0 0)"))).toEqual([0, 0, 0]);
    expect(bytes(parseCssColor("lab(100% 0 0 / 0.4)"))).toEqual([255, 255, 255]);
  });

  it("handles the rgb() and color(srgb ...) forms browsers serialise to", () => {
    expect(bytes(parseCssColor("rgb(250, 249, 244)"))).toEqual([250, 249, 244]);
    expect(bytes(parseCssColor("rgba(11, 11, 8, 1)"))).toEqual([11, 11, 8]);
    expect(bytes(parseCssColor("rgb(100% 50% 0%)"))).toEqual([255, 128, 0]);
    expect(bytes(parseCssColor("color(srgb 0.98039 0.97647 0.95686)"))).toEqual([
      250, 249, 244,
    ]);
    expect(bytes(parseCssColor("color(srgb 1 0 0)"))).toEqual([255, 0, 0]);
  });

  it("handles hex in three and six digit form", () => {
    expect(bytes(parseCssColor("#ea580c"))).toEqual([234, 88, 12]);
    expect(bytes(parseCssColor("#FFF"))).toEqual([255, 255, 255]);
  });

  it("returns null for values it cannot resolve", () => {
    expect(parseCssColor("")).toBeNull();
    expect(parseCssColor("transparent")).toBeNull();
    expect(parseCssColor("inherit")).toBeNull();
    expect(parseCssColor("color(display-p3 1 0 0)")).toBeNull();
    expect(parseCssColor("lab(50)")).toBeNull();
  });

  it("clamps out-of-gamut lab() to the sRGB cube", () => {
    expect(bytes(parseCssColor("lab(90% 130 130)"))).toEqual([255, 0, 0]);
  });
});

describe("BAYER_8X8", () => {
  it("holds the 64 distinct ordered-dither thresholds", () => {
    expect(BAYER_8X8).toHaveLength(64);
    expect(new Set(BAYER_8X8).size).toBe(64);
    expect(Math.min(...BAYER_8X8)).toBe(0);
    expect(Math.max(...BAYER_8X8)).toBe(252);
  });

  it("tiles with REPEAT wrapping", () => {
    expect(bayerAt(0, 0)).toBe(0);
    expect(bayerAt(8, 8)).toBe(0);
    expect(bayerAt(-8, -8)).toBe(0);
    expect(bayerAt(1, 0)).toBe(192 / 255);
    expect(bayerAt(9, 0)).toBe(192 / 255);
  });
});

describe("stippleValue", () => {
  it("is dark at the top edge and full-bodied near the bottom", () => {
    const width = 120;
    const height = 60;
    for (let x = 0; x < width; x += 7) {
      expect(stippleValue(x, 0, width, height, 1.7)).toBe(0);
      expect(stippleValue(x, Math.round(height * 0.06), width, height, 1.7)).toBe(0);
    }
    const bottom = Math.max(
      ...Array.from({ length: width }, (_, x) => stippleValue(x, height - 1, width, height, 1.7))
    );
    expect(bottom).toBeGreaterThan(0.5);
  });

  it("stays inside 0-1 and drifts over time", () => {
    for (let i = 0; i < 200; i += 1) {
      const value = stippleValue(i % 37, i % 53, 37, 53, i * 0.11);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }
    expect(stippleValue(11, 40, 37, 53, 0)).not.toBe(stippleValue(11, 40, 37, 53, 2));
  });
});

describe("softenColor", () => {
  it("keeps greys and unsoftened colours untouched", () => {
    expect(toByteChannels(softenColor([0.5, 0.5, 0.5], 0.5))).toEqual([128, 128, 128]);
    const accent: Rgb = [234 / 255, 88 / 255, 12 / 255];
    expect(softenColor(accent, ACCENT_SOFTENING.light)).toEqual(accent);
  });

  it("moves a saturated accent toward the spec's oxide without changing luma", () => {
    const signal: Rgb = [1, 105 / 255, 0];
    const oxide = toByteChannels(softenColor(signal, ACCENT_SOFTENING.dark));
    const [r, g, b] = oxide;
    const luma = (c: Rgb) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
    expect(Math.abs(luma(oxide.map((v) => v / 255) as unknown as Rgb) - luma(signal))).toBeLessThan(0.01);
    // spec dark oxide is #c7603a; the softened --signal lands beside it
    expect(r).toBeGreaterThan(180);
    expect(g).toBeGreaterThan(90);
    expect(g).toBeLessThan(140);
    expect(b).toBeGreaterThan(30);
  });
});
