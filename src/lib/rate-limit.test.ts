import { beforeEach, describe, expect, it } from "vitest";
import { callerKey, rateLimit, resetRateLimits } from "@/lib/rate-limit";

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

  it("keeps buckets independent per caller", () => {
    const now = 1_000_000;
    for (let i = 0; i < 12; i += 1) rateLimit("a", { now });
    expect(rateLimit("a", { now }).allowed).toBe(false);
    expect(rateLimit("b", { now }).allowed).toBe(true);
  });
});

describe("callerKey", () => {
  it("uses the first forwarded hop", () => {
    const req = new Request("http://localhost/api/ask", {
      headers: { "x-forwarded-for": "203.0.113.9, 10.0.0.1" },
    });
    expect(callerKey(req)).toBe("203.0.113.9");
  });

  it("falls back to other headers, then to unknown", () => {
    expect(
      callerKey(new Request("http://localhost", { headers: { "x-real-ip": "198.51.100.4" } }))
    ).toBe("198.51.100.4");
    expect(callerKey(new Request("http://localhost"))).toBe("unknown");
  });
});
