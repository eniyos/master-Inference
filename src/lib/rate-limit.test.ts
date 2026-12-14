import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  callerIdentity,
  callerKey,
  rateLimit,
  rateLimitLimits,
  resetRateLimits,
  trackedKeyCount,
} from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows a burst up to capacity, then refuses with a retry hint", () => {
    const now = 1_000_000;
    for (let i = 0; i < 12; i += 1) {
      expect(rateLimit("1.2.3.4", { now }).allowed, `call ${i}`).toBe(true);
    }
    const blocked = rateLimit("1.2.3.4", { now });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("refills over time", () => {
    const now = 1_000_000;
    for (let i = 0; i < 12; i += 1) rateLimit("5.6.7.8", { now });
    expect(rateLimit("5.6.7.8", { now }).allowed).toBe(false);
    expect(rateLimit("5.6.7.8", { now: now + 5_000 }).allowed).toBe(true);
  });

  it("stays bounded when callers rotate keys", () => {
    const now = 1_000_000;
    const cap = rateLimitLimits.maxTrackedKeys;
    for (let i = 0; i < cap + 500; i += 1) {
      rateLimit(`k${i}`, { now });
    }
    expect(trackedKeyCount()).toBeLessThanOrEqual(cap);
  });

  it("keeps buckets independent per caller", () => {
    const now = 1_000_000;
    for (let i = 0; i < 12; i += 1) rateLimit("a", { now });
    expect(rateLimit("a", { now }).allowed).toBe(false);
    expect(rateLimit("b", { now }).allowed).toBe(true);
  });
});

describe("callerKey", () => {
  const originalHops = process.env.AI_TRUSTED_PROXY_HOPS;

  afterEach(() => {
    if (originalHops === undefined) delete process.env.AI_TRUSTED_PROXY_HOPS;
    else process.env.AI_TRUSTED_PROXY_HOPS = originalHops;
  });

  it("trusts no forwarding header by default", () => {
    const req = new Request("http://localhost/api/ask", {
      headers: { "x-forwarded-for": "203.0.113.9" },
    });
    expect(callerKey(req)).toBe("direct");
    expect(callerIdentity(req).trusted).toBe(false);
  });

  it("ignores a client-forged leftmost hop once a proxy is declared", () => {
    process.env.AI_TRUSTED_PROXY_HOPS = "1";
    const req = new Request("http://localhost/api/ask", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(callerKey(req)).toBe("10.0.0.1");
    expect(callerIdentity(req).trusted).toBe(true);
  });

  it("reads further left when the proxy depth says so", () => {
    process.env.AI_TRUSTED_PROXY_HOPS = "2";
    const req = new Request("http://localhost/api/ask", {
      headers: { "x-forwarded-for": "198.51.100.7, 203.0.113.9, 10.0.0.1" },
    });
    expect(callerKey(req)).toBe("203.0.113.9");
  });

  it("trusts no headers when the depth is zero", () => {
    process.env.AI_TRUSTED_PROXY_HOPS = "0";
    const req = new Request("http://localhost/api/ask", {
      headers: { "x-forwarded-for": "203.0.113.9", "x-real-ip": "198.51.100.4" },
    });
    expect(callerKey(req)).toBe("direct");
  });

  it("falls back to other headers, then to unknown", () => {
    process.env.AI_TRUSTED_PROXY_HOPS = "1";
    expect(
      callerKey(new Request("http://localhost", { headers: { "x-real-ip": "198.51.100.4" } }))
    ).toBe("198.51.100.4");
    expect(callerKey(new Request("http://localhost"))).toBe("unknown");
  });
});
