/**
 * Pure helpers behind the dithered footer wave banner: the ordered-dither
 * table, a CSS colour resolver (the site's tokens resolve to `lab()` in
 * supporting browsers, so hex parsing is not enough), and the Canvas 2D
 * stipple field used when WebGL is unavailable.
 */

export type Rgb = readonly [number, number, number];

export interface FooterWavePalette {
  readonly isDark: boolean;
  /** Paper colour the wave dissolves into (`--background`). */
  readonly paper: Rgb;
  /** Accent the dither inks in with (`--signal`). */
  readonly wave: Rgb;
}

/** Spec defaults, used when a token cannot be resolved from the document. */
export const FOOTER_WAVE_FALLBACK = {
  dark: {
    paper: [20 / 255, 19 / 255, 17 / 255] as Rgb,
    wave: [199 / 255, 96 / 255, 58 / 255] as Rgb,
  },
  light: {
    paper: [246 / 255, 244 / 255, 239 / 255] as Rgb,
    wave: [232 / 255, 82 / 255, 25 / 255] as Rgb,
  },
} as const;

/** 8x8 Bayer threshold matrix, 0-255, row-major (matches the GLSL texture). */
export const BAYER_8X8: readonly number[] = [
  0, 192, 48, 240, 12, 204, 60, 252,
  128, 64, 176, 112, 140, 76, 188, 124,
  32, 224, 16, 208, 44, 236, 28, 220,
  160, 96, 144, 80, 172, 108, 156, 92,
  8, 200, 56, 248, 4, 196, 52, 244,
  136, 72, 184, 120, 132, 68, 180, 116,
  40, 232, 24, 216, 36, 228, 20, 212,
  168, 104, 152, 88, 164, 100, 148, 84,
];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const LUMA = [0.2126, 0.7152, 0.0722] as const;

/**
 * Pull a saturated UI accent toward its own luminance. `--signal` is tuned for
 * text and icons, so unmixed it floods the dither field; the spec's oxide is
 * the same hue at roughly half the chroma.
 */
export function softenColor(color: Rgb, amount: number): Rgb {
  const mix = clamp01(amount);
  if (mix === 0) return color;
  const luma = color[0] * LUMA[0] + color[1] * LUMA[1] + color[2] * LUMA[2];
  return [
    color[0] + (luma - color[0]) * mix,
    color[1] + (luma - color[1]) * mix,
    color[2] + (luma - color[2]) * mix,
  ];
}

/** How far each theme's accent moves toward the oxide in the spec. */
export const ACCENT_SOFTENING = { dark: 0.45, light: 0 } as const;

/** Threshold for one stipple cell, normalised to 0-1 with REPEAT wrapping. */
export function bayerAt(x: number, y: number): number {
  return BAYER_8X8[mod(y, 8) * 8 + mod(x, 8)] / 255;
}

function mod(value: number, size: number): number {
  const floored = Math.floor(value);
  return ((floored % size) + size) % size;
}

/**
 * Intensity of the Canvas 2D fallback field at one low-resolution pixel.
 * Mirrored by the WebGL shader's mood: a drifting interference pattern that
 * ramps up from nothing at the top edge to full strength at the bottom.
 */
export function stippleValue(
  x: number,
  y: number,
  width: number,
  height: number,
  elapsed: number
): number {
  const nx = (x / width) * (width / height);
  const ny = y / height;
  const fade = Math.max(0, (ny - 0.1) * 1.15);
  const t = elapsed * 0.45;
  return Math.abs(Math.sin(nx * 2.1 + t) * Math.cos(ny * 3.2 - t * 0.7)) * fade;
}

/** Parse a CSS colour string into linear-position-independent sRGB 0-1 channels. */
export function parseCssColor(value: string): Rgb | null {
  const input = value.trim().toLowerCase();
  if (!input) return null;

  if (input.startsWith("#")) return parseHex(input);

  const call = /^([a-z]+)\((.*)\)$/.exec(input);
  if (!call) return null;

  const fn = call[1];
  const parts = splitArgs(call[2]);

  switch (fn) {
    case "rgb":
    case "rgba":
      return parseRgbChannels(parts, 255);
    case "color":
      return parseColorFunction(parts);
    case "lab":
      return parseLab(parts);
    case "lch":
      return parseLch(parts);
    case "oklab":
      return parseOklab(parts);
    case "oklch":
      return parseOklch(parts);
    default:
      return null;
  }
}

function splitArgs(body: string): string[] {
  const withoutAlpha = body.split("/")[0];
  return withoutAlpha
    .replace(/,/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function parseHex(value: string): Rgb | null {
  const hex = value.slice(1);
  if (!/^[0-9a-f]+$/.test(hex)) return null;
  if (hex.length === 3 || hex.length === 4) {
    const [r, g, b] = [0, 1, 2].map((index) => parseInt(hex[index].repeat(2), 16));
    return [r / 255, g / 255, b / 255];
  }
  if (hex.length === 6 || hex.length === 8) {
    const [r, g, b] = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16));
    return [r / 255, g / 255, b / 255];
  }
  return null;
}

function channel(token: string, scale: number): number | null {
  if (token.endsWith("%")) {
    const percent = Number.parseFloat(token);
    return Number.isFinite(percent) ? percent / 100 : null;
  }
  const number = Number.parseFloat(token);
  return Number.isFinite(number) ? number / scale : null;
}

function parseRgbChannels(parts: string[], scale: number): Rgb | null {
  if (parts.length < 3) return null;
  const channels = parts.slice(0, 3).map((part) => channel(part, scale));
  if (channels.some((value) => value === null)) return null;
  const [r, g, b] = channels as number[];
  return [clamp01(r), clamp01(g), clamp01(b)];
}

function parseColorFunction(parts: string[]): Rgb | null {
  const space = parts[0];
  if (space === "srgb" || space === "srgb-linear") {
    const channels = parseRgbChannels(parts.slice(1), 1);
    if (!channels) return null;
    if (space === "srgb") return channels;
    const [r, g, b] = channels;
    return [encodeGamma(r), encodeGamma(g), encodeGamma(b)];
  }
  if (space === "lab" || space === "lch" || space === "oklab" || space === "oklch") {
    return parseCssColor(`${space}(${parts.slice(1).join(" ")})`);
  }
  return null;
}

function numberToken(token: string | undefined, percentScale: number): number | null {
  if (token === undefined) return null;
  if (token.endsWith("%")) {
    const percent = Number.parseFloat(token);
    return Number.isFinite(percent) ? (percent / 100) * percentScale : null;
  }
  const number = Number.parseFloat(token);
  return Number.isFinite(number) ? number : null;
}

const DEG = Math.PI / 180;

function parseLab(parts: string[]): Rgb | null {
  if (parts.length < 3) return null;
  const l = numberToken(parts[0], 100);
  const a = numberToken(parts[1], 125);
  const b = numberToken(parts[2], 125);
  if (l === null || a === null || b === null) return null;
  return labToSrgb(l, a, b);
}

function parseLch(parts: string[]): Rgb | null {
  if (parts.length < 3) return null;
  const l = numberToken(parts[0], 100);
  const c = numberToken(parts[1], 150);
  const h = numberToken(parts[2], 360);
  if (l === null || c === null || h === null) return null;
  return labToSrgb(l, c * Math.cos(h * DEG), c * Math.sin(h * DEG));
}

function parseOklab(parts: string[]): Rgb | null {
  if (parts.length < 3) return null;
  const l = numberToken(parts[0], 1);
  const a = numberToken(parts[1], 0.4);
  const b = numberToken(parts[2], 0.4);
  if (l === null || a === null || b === null) return null;
  return oklabToSrgb(l, a, b);
}

function parseOklch(parts: string[]): Rgb | null {
  if (parts.length < 3) return null;
  const l = numberToken(parts[0], 1);
  const c = numberToken(parts[1], 0.4);
  const h = numberToken(parts[2], 360);
  if (l === null || c === null || h === null) return null;
  return oklabToSrgb(l, c * Math.cos(h * DEG), c * Math.sin(h * DEG));
}

const LAB_EPSILON = 216 / 24389;
const LAB_KAPPA = 24389 / 27;

// D50 white point (CSS Color 4) and the D50 → D65 Bradford adaptation, so
// `lab()` values resolve to the same sRGB the compositor paints.
const D50 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585] as const;
const D50_TO_D65 = [
  0.955473421488075, -0.02309845494876471, 0.06325924320057072,
  -0.0283697093338637, 1.0099953980813041, 0.021041441191917323,
  0.012314014864481998, -0.020507649298898964, 1.330365926242124,
] as const;
const D65_TO_SRGB = [
  3.2409699419045226, -1.537383177570094, -0.4986107602930034,
  -0.9692436362808796, 1.8759675015077202, 0.04155505740717559,
  0.05563007969699366, -0.20397695888897652, 1.0569715142428786,
] as const;

function multiply(matrix: readonly number[], vec: readonly [number, number, number]) {
  return [
    matrix[0] * vec[0] + matrix[1] * vec[1] + matrix[2] * vec[2],
    matrix[3] * vec[0] + matrix[4] * vec[1] + matrix[5] * vec[2],
    matrix[6] * vec[0] + matrix[7] * vec[1] + matrix[8] * vec[2],
  ] as const;
}

export function labToSrgb(l: number, a: number, b: number): Rgb {
  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const xyz = [
    Math.pow(fx, 3) > LAB_EPSILON ? Math.pow(fx, 3) : (116 * fx - 16) / LAB_KAPPA,
    l > LAB_KAPPA * LAB_EPSILON ? Math.pow((l + 16) / 116, 3) : l / LAB_KAPPA,
    Math.pow(fz, 3) > LAB_EPSILON ? Math.pow(fz, 3) : (116 * fz - 16) / LAB_KAPPA,
  ] as const;

  const d65 = multiply(D50_TO_D65, [xyz[0] * D50[0], xyz[1] * D50[1], xyz[2] * D50[2]]);
  const linear = multiply(D65_TO_SRGB, d65);
  return [encodeGamma(linear[0]), encodeGamma(linear[1]), encodeGamma(linear[2])];
}

export function oklabToSrgb(l: number, a: number, b: number): Rgb {
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const lc = l_ * l_ * l_;
  const mc = m_ * m_ * m_;
  const sc = s_ * s_ * s_;
  const linear = [
    4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc,
    -1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc,
    -0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc,
  ] as const;
  return [encodeGamma(linear[0]), encodeGamma(linear[1]), encodeGamma(linear[2])];
}

function encodeGamma(value: number): number {
  const c = clamp01(value);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

/** 0-255 channels, for canvas 2D fills. */
export function toByteChannels(color: Rgb): [number, number, number] {
  return [
    Math.round(clamp01(color[0]) * 255),
    Math.round(clamp01(color[1]) * 255),
    Math.round(clamp01(color[2]) * 255),
  ];
}
