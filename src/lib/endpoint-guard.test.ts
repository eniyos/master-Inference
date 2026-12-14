import { afterEach, describe, expect, it } from "vitest";
import { assertSafeEndpoint, isAddressSafe } from "@/lib/endpoint-guard";

const originalEnv = process.env.AI_ALLOW_LOCAL_HOSTS;

afterEach(() => {
  if (originalEnv === undefined) delete process.env.AI_ALLOW_LOCAL_HOSTS;
  else process.env.AI_ALLOW_LOCAL_HOSTS = originalEnv;
});

describe("isAddressSafe", () => {
  it("rejects loopback, private, link-local, and metadata addresses", () => {
    for (const address of [
      "127.0.0.1",
      "127.9.9.9",
      "10.0.0.5",
      "172.16.4.4",
      "192.168.1.10",
      "169.254.169.254",
      "100.64.0.1",
      "0.0.0.0",
      "::1",
      "fd00:ec2::254",
      "fe80::1",
      "::ffff:127.0.0.1",
    ]) {
      expect(isAddressSafe(address), address).toBe(false);
    }
  });

  it("accepts public addresses", () => {
    for (const address of ["8.8.8.8", "1.1.1.1", "2606:4700::1111"]) {
      expect(isAddressSafe(address), address).toBe(true);
    }
  });
});

describe("assertSafeEndpoint", () => {
  it("rejects non-http schemes and malformed URLs", async () => {
    expect(await assertSafeEndpoint("ftp://example.com")).toBeNull();
    expect(await assertSafeEndpoint("file:///etc/passwd")).toBeNull();
    expect(await assertSafeEndpoint("not a url")).toBeNull();
  });

  it("rejects loopback and private literals", async () => {
    expect(await assertSafeEndpoint("http://127.0.0.1:8765")).toBeNull();
    expect(await assertSafeEndpoint("http://localhost:11434/v1")).toBeNull();
    expect(await assertSafeEndpoint("http://10.1.2.3/v1")).toBeNull();
    expect(await assertSafeEndpoint("http://[::1]:8000/v1")).toBeNull();
  });

  it("blocks cloud metadata even when local hosts are allowed", async () => {
    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(await assertSafeEndpoint("http://169.254.169.254/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://metadata.google.internal")).toBeNull();
  });

  it("allows local servers only when AI_ALLOW_LOCAL_HOSTS is set", async () => {
    delete process.env.AI_ALLOW_LOCAL_HOSTS;
    expect(await assertSafeEndpoint("http://127.0.0.1:11434/v1")).toBeNull();

    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(await assertSafeEndpoint("http://127.0.0.1:11434/v1/")).toBe(
      "http://127.0.0.1:11434/v1"
    );
  });

  it("rejects hostnames that do not resolve", async () => {
    expect(await assertSafeEndpoint("http://no-such-host.invalid/v1")).toBeNull();
  });
});
