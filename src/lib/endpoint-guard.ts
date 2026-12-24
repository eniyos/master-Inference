import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const METADATA_HOSTS = new Set([
  "169.254.169.254",
  "169.254.170.2",
  "100.100.100.200",
  "metadata.google.internal",
  "metadata.goog",
  "fd00:ec2::254",
]);

export type AddressClass = "public" | "private" | "metadata";

export interface SafeEndpoint {
  url: string;
  hostname: string;
  addresses: string[];
}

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

/**
 * Expands an IPv6 address into its eight 16-bit groups. A trailing dotted
 * IPv4 part (::ffff:127.0.0.1) becomes two groups, so mapped and compatible
 * forms are classified structurally rather than by string shape: `::ffff:7f00:1`
 * is the same address as `::ffff:127.0.0.1`.
 */
function ipv6Groups(host: string): number[] | null {
  const withoutZone = host.split("%")[0].toLowerCase();
  if (!withoutZone.includes(":")) return null;

  const halves = withoutZone.split("::");
  if (halves.length > 2) return null;

  const toGroups = (part: string): number[] | null => {
    if (!part) return [];
    const chunks = part.split(":");
    const groups: number[] = [];
    for (let i = 0; i < chunks.length; i += 1) {
      const chunk = chunks[i];
      if (chunk.includes(".")) {
        if (i !== chunks.length - 1) return null;
        const v4 = chunk.split(".").map(Number);
        if (v4.length !== 4 || v4.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
          return null;
        }
        groups.push((v4[0] << 8) | v4[1], (v4[2] << 8) | v4[3]);
        continue;
      }
      if (!/^[0-9a-f]{1,4}$/.test(chunk)) return null;
      groups.push(parseInt(chunk, 16));
    }
    return groups;
  };

  const head = toGroups(halves[0]);
  if (!head) return null;
  if (halves.length === 1) return head.length === 8 ? head : null;

  const tail = toGroups(halves[1]);
  if (!tail) return null;
  const missing = 8 - head.length - tail.length;
  if (missing < 1) return null;
  return [...head, ...new Array<number>(missing).fill(0), ...tail];
}

function groupsToIpv4(high: number, low: number): string {
  return [high >> 8, high & 0xff, low >> 8, low & 0xff].join(".");
}

function ipv6IsPrivate(host: string): boolean {
  const groups = ipv6Groups(host);
  if (!groups) return true;

  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;

  if (groups.every((g) => g === 0)) return true;
  if (groups.slice(0, 7).every((g) => g === 0) && g7 === 1) return true;
  if ((g0 & 0xffc0) === 0xfe80) return true;
  if ((g0 & 0xfe00) === 0xfc00) return true;
  if ((g0 & 0xff00) === 0xff00) return true;

  const embedded = (high: number, low: number): boolean => ipv4IsPrivate(groupsToIpv4(high, low));

  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0xffff) {
    return embedded(g6, g7);
  }
  if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
    return embedded(g6, g7);
  }
  if (g0 === 0x2002) return embedded(g1, g2);
  // Local-use NAT64 prefix 64:ff9b:1::/48 is not globally routable.
  if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0x0001) return true;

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

function ipv4IsMetadata(host: string): boolean {
  return host === "169.254.169.254" || host === "169.254.170.2";
}

function isLinkLocalAddress(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "").toLowerCase();
  const family = isIP(bare);
  if (family === 4) {
    const parts = bare.split(".").map(Number);
    return parts[0] === 169 && parts[1] === 254;
  }
  if (family === 6) {
    const groups = ipv6Groups(bare);
    if (!groups) return false;
    const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
    if ((g0 & 0xffc0) === 0xfe80) return true;
    if (g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0 && (g5 === 0xffff || g5 === 0)) {
      return isLinkLocalAddress(groupsToIpv4(g6, g7));
    }
  }
  return false;
}

/** Classifies an address so metadata stays blocked even when local hosts are allowed. */
export function classifyAddress(address: string): AddressClass {
  const bare = address.replace(/^\[|\]$/g, "").toLowerCase();
  if (METADATA_HOSTS.has(bare)) return "metadata";

  const family = isIP(bare);
  if (family === 4) {
    if (ipv4IsMetadata(bare)) return "metadata";
    return ipv4IsPrivate(bare) ? "private" : "public";
  }
  if (family === 6) {
    const groups = ipv6Groups(bare);
    if (!groups) return "private";
    const [g0, g1, g2, g3, g4, g5, g6, g7] = groups;
    const mapped =
      g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && (g5 === 0xffff || g5 === 0);
    if (mapped) return classifyAddress(groupsToIpv4(g6, g7));
    if (g0 === 0x2002) return classifyAddress(groupsToIpv4(g1, g2));
    // NAT64 well-known prefix 64:ff9b::/96 carries an IPv4 destination.
    if (g0 === 0x0064 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0 && g5 === 0) {
      return classifyAddress(groupsToIpv4(g6, g7));
    }
    if (ipv6IsPrivate(bare)) return "private";
    void g4;
    return "public";
  }
  return "public";
}

export function isAddressSafe(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, "");
  if (METADATA_HOSTS.has(bare.toLowerCase())) return false;
  return classifyAddress(bare) === "public";
}

/**
 * Resolves a client-supplied endpoint to the destination the proxy may reach.
 *
 * Guards Ask AI against SSRF: private, loopback, link-local, unique-local, and
 * cloud-metadata destinations are rejected as literals and after DNS
 * resolution. The returned addresses are what the caller must connect to, so a
 * hostname that re-resolves to a private address between check and request
 * cannot be used. Self-hosted local providers stay available when
 * AI_ALLOW_LOCAL_HOSTS is set; metadata and link-local endpoints stay blocked
 * even then.
 */
export async function resolveSafeEndpoint(raw: string): Promise<SafeEndpoint | null> {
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

  const normalized = url.toString().replace(/\/+$/, "");
  const literalFamily = isIP(host);

  if (literalFamily !== 0) {
    const addressClass = classifyAddress(host);
    if (addressClass === "metadata") return null;
    if (isLinkLocalAddress(host)) return null;
    if (addressClass === "private" && !allowLocalHosts()) return null;
    return { url: normalized, hostname: host, addresses: [host] };
  }

  if (hostnameIsLocal(host) && !allowLocalHosts()) return null;

  let addresses: Array<{ address: string }>;
  try {
    addresses = await lookup(host, { all: true, verbatim: true });
  } catch {
    return null;
  }
  if (addresses.length === 0) return null;
  if (
    addresses.some(
      (a) =>
        classifyAddress(a.address) === "metadata" ||
        isLinkLocalAddress(a.address)
    )
  ) {
    return null;
  }
  if (!allowLocalHosts() && !addresses.every((a) => isAddressSafe(a.address))) {
    return null;
  }

  return {
    url: normalized,
    hostname: host,
    addresses: addresses.map((a) => a.address),
  };
}

export async function assertSafeEndpoint(raw: string): Promise<string | null> {
  const resolved = await resolveSafeEndpoint(raw);
  return resolved?.url ?? null;
}
