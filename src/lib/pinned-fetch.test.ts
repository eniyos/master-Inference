import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { postJsonPinned } from "@/lib/pinned-fetch";

let server: Server;
let port = 0;
let lastPath = "";

beforeAll(async () => {
  server = createServer((req, res) => {
    lastPath = req.url ?? "";
    if ((req.url ?? "").includes("no-content")) {
      res.writeHead(204);
      res.end();
      return;
    }
    if ((req.url ?? "").includes("not-modified")) {
      res.writeHead(304);
      res.end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as AddressInfo).port;
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe("postJsonPinned", () => {
  it("connects to the pinned address without resolving the hostname", async () => {
    const res = await postJsonPinned({
      // A name that does not resolve: only the pin can make this request work.
      url: `http://unresolvable.invalid:${port}/v1/chat/completions`,
      addresses: ["127.0.0.1"],
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: "m", messages: [] }),
      signal: new AbortController().signal,
    });
    expect(res.status).toBe(200);
    expect(lastPath).toBe("/v1/chat/completions");
    expect(await res.json()).toEqual({ ok: true });
  });

  it("settles on a null-body status instead of throwing", async () => {
    for (const [path, status] of [
      ["/v1/no-content", 204],
      ["/v1/not-modified", 304],
    ] as const) {
      const res = await postJsonPinned({
        url: `http://unresolvable.invalid:${port}${path}`,
        addresses: ["127.0.0.1"],
        headers: { "content-type": "application/json" },
        body: "{}",
        signal: new AbortController().signal,
      });
      expect(res.status).toBe(status);
      expect(res.body).toBeNull();
    }
  });

  it("propagates an aborted signal", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      postJsonPinned({
        url: `http://unresolvable.invalid:${port}/v1/chat/completions`,
        addresses: ["127.0.0.1"],
        headers: { "content-type": "application/json" },
        body: "{}",
        signal: controller.signal,
      })
    ).rejects.toThrow();
  });
});
