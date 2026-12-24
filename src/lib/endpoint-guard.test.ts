import { afterEach, describe, expect, it } from "vitest";
import {
  assertSafeEndpoint,
  classifyAddress,
  isAddressSafe,
  resolveSafeEndpoint,
} from "@/lib/endpoint-guard";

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
      "::ffff:7f00:1",
      "::ffff:a9fe:a9fe",
      "::ffff:a00:1",
      "::ffff:c0a8:101",
      "0:0:0:0:0:ffff:127.0.0.1",
      "2002:7f00:1::1",
      "::127.0.0.1",
      "64:ff9b::7f00:1",
      "64:ff9b::a9fe:a9fe",
    ]) {
      expect(isAddressSafe(address), address).toBe(false);
    }
  });

  it("accepts public addresses", () => {
    for (const address of [
      "8.8.8.8",
      "1.1.1.1",
      "2606:4700::1111",
      "::ffff:8.8.8.8",
      "::ffff:808:808",
      "2002:808:808::1",
      "64:ff9b::808:808",
    ]) {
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

  it("classifies mapped IPv6 structurally, not by string shape", async () => {
    expect(isAddressSafe("::ffff:7f00:1")).toBe(false);
    expect(isAddressSafe("::ffff:808:808")).toBe(true);
  });

  it("rejects loopback and private literals", async () => {
    expect(await assertSafeEndpoint("http://127.0.0.1:8765")).toBeNull();
    expect(await assertSafeEndpoint("http://localhost:11434/v1")).toBeNull();
    expect(await assertSafeEndpoint("http://10.1.2.3/v1")).toBeNull();
    expect(await assertSafeEndpoint("http://[::1]:8000/v1")).toBeNull();
    expect(await assertSafeEndpoint("http://[::ffff:7f00:1]:8765")).toBeNull();
    expect(await assertSafeEndpoint("http://[::ffff:a9fe:a9fe]/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://[64:ff9b:1::a9fe:a9fe]/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://100.100.100.200/latest")).toBeNull();
  });

  it("blocks cloud metadata even when local hosts are allowed", async () => {
    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(await assertSafeEndpoint("http://169.254.169.254/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://169.254.170.2")).toBeNull();
    expect(await assertSafeEndpoint("http://metadata.google.internal")).toBeNull();
    expect(await assertSafeEndpoint("http://[::ffff:a9fe:a9fe]/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://[fd00:ec2::254]/latest")).toBeNull();
    expect(await assertSafeEndpoint("http://[64:ff9b::a9fe:a9fe]/latest")).toBeNull();
  });

  it("separates metadata from ordinary private addresses", async () => {
    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(classifyAddress("169.254.169.254")).toBe("metadata");
    expect(classifyAddress("::ffff:169.254.169.254")).toBe("metadata");
    expect(classifyAddress("10.0.0.1")).toBe("private");
    expect(classifyAddress("::1")).toBe("private");
    expect(classifyAddress("8.8.8.8")).toBe("public");
  });

  it("classifies new metadata and local-use NAT64 ranges as blocked", () => {
    expect(classifyAddress("100.100.100.200")).toBe("metadata");
    expect(classifyAddress("::ffff:100.100.100.200")).toBe("metadata");
    expect(classifyAddress("64:ff9b:1::a9fe:a9fe")).toBe("private");
    expect(classifyAddress("64:ff9b:1::808:808")).toBe("private");
    expect(isAddressSafe("100.100.100.200")).toBe(false);
    expect(isAddressSafe("64:ff9b:1::a9fe:a9fe")).toBe(false);
  });

  it("keeps link-local, metadata, and local-use NAT64 blocked when local hosts are allowed", async () => {
    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(classifyAddress("fe80::1")).toBe("private");
    expect(await assertSafeEndpoint("http://[fe80::1]/")).toBeNull();
    expect(await assertSafeEndpoint("http://[fe80::a9fe:a9fe]/")).toBeNull();
    expect(await assertSafeEndpoint("http://169.254.1.1/")).toBeNull();
    expect(await assertSafeEndpoint("http://[::ffff:169.254.1.1]/")).toBeNull();
    expect(await assertSafeEndpoint("http://100.100.100.200/")).toBeNull();
  });

  it("allows local servers only when AI_ALLOW_LOCAL_HOSTS is set", async () => {
    delete process.env.AI_ALLOW_LOCAL_HOSTS;
    expect(await assertSafeEndpoint("http://127.0.0.1:11434/v1")).toBeNull();

    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    expect(await assertSafeEndpoint("http://127.0.0.1:11434/v1/")).toBe(
      "http://127.0.0.1:11434/v1"
    );
  });

  it("returns the resolved addresses the connection must use", async () => {
    const resolved = await resolveSafeEndpoint("http://127.0.0.1:11434/v1/");
    process.env.AI_ALLOW_LOCAL_HOSTS = "1";
    const local = await resolveSafeEndpoint("http://127.0.0.1:11434/v1/");
    expect(local).not.toBeNull();
    expect(local?.addresses).toEqual(["127.0.0.1"]);
    expect(local?.url).toBe("http://127.0.0.1:11434/v1");
    delete process.env.AI_ALLOW_LOCAL_HOSTS;
    expect(resolved).toBeNull();
  });

  it("rejects hostnames that do not resolve", async () => {
    expect(await assertSafeEndpoint("http://no-such-host.invalid/v1")).toBeNull();
  });
});
