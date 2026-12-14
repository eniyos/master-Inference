import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const METADATA_HOSTS = new Set([
  "169.254.169.254",
  "metadata.google.internal",
  "metadata.goog",
  "fd00:ec2::254",
]);

function allowLocalHosts(): boolean {
  const raw = process.env.AI_ALLOW_LOCAL_HOSTS?.trim().toLowerCase();
  return raw === "1" || raw === "true" || raw === "yes";
}

function ipv4IsPrivate(host: string): boolean {
  const parts = host.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

function ipv6IsPrivate(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "::" || h === "::1") return true;
  if (h.startsWith("fe8") || h.startsWith("fe9") || h.startsWith("fea") || h.startsWith("feb")) {
    return true;
  }
  if (h.startsWith("fc") || h.startsWith("fd")) return true;
  const mapped = h.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return ipv4IsPrivate(mapped[1]);
  return false;
}

function hostnameIsLocal(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, "");
  return (
    h === "localhost" ||
    h === "localhost.localdomain" ||
    h.endsWith(".localhost") ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".home.arpa")
  );
}

export function isAddressSafe(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "");
  if (METADATA_HOSTS.has(bare.toLowerCase())) return false;
  const family = isIP(bare);
  if (family === 4) return !ipv4IsPrivate(bare);
  if (family === 6) return !ipv6IsPrivate(bare);
  return true;
}

/**
 * Returns a normalized endpoint URL when the server may fetch it, or null.
 *
 * Guards the Ask AI proxy against SSRF: a client picks the base URL, so private,
 * loopback, link-local, and cloud-metadata destinations are rejected both as
 * literals and after DNS resolution. Self-hosted local providers (Ollama, vLLM,
 * SGLang, LM Studio) stay available when AI_ALLOW_LOCAL_HOSTS is set; metadata
 * endpoints stay blocked even then.
 */
export async function assertSafeEndpoint(raw: string): Promise<string | null> {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host) return null;
  if (METADATA_HOSTS.has(host)) return null;

  const literalFamily = isIP(host);
  if (literalFamily !== 0) {
    if (!allowLocalHosts() && !isAddressSafe(host)) return null;
    return url.toString().replace(/\/+$/, "");
  }

  if (hostnameIsLocal(host) && !allowLocalHosts()) return null;

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    return null;
  }
  if (addresses.length === 0) return null;
  if (!allowLocalHosts() && !addresses.every((a) => isAddressSafe(a.address))) {
    return null;
  }

  return url.toString().replace(/\/+$/, "");
}
