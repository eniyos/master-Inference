import { request as httpRequest, type IncomingMessage, type ClientRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { Readable } from "node:stream";

export interface PinnedPostOptions {
  url: string;
  addresses: string[];
  headers: Record<string, string>;
  body: string;
  signal: AbortSignal;
  timeoutMs?: number;
}

type LookupOption = {
  all?: boolean;
};

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | Array<{ address: string; family: number }>,
  family?: number
) => void;

function toResponse(res: IncomingMessage): Response {
  const headers = new Headers();
  for (const [key, value] of Object.entries(res.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  const body = Readable.toWeb(res) as unknown as ReadableStream<Uint8Array>;
  return new Response(body, {
    status: res.statusCode ?? 502,
    statusText: res.statusMessage ?? "",
    headers,
  });
}

/**
 * POSTs JSON to a URL while connecting only to the addresses already validated
 * for it. The hostname is still used for the Host header and TLS SNI, so a
 * hostname whose DNS answer changes after the guard ran cannot redirect the
 * socket to a private address.
 */
export function postJsonPinned({
  url,
  addresses,
  headers,
  body,
  signal,
  timeoutMs = 60_000,
}: PinnedPostOptions): Promise<Response> {
  const target = new URL(url);
  const isHttps = target.protocol === "https:";
  const hosts = addresses.length > 0 ? addresses : [target.hostname];

  const lookup = (
    _hostname: string,
    options: LookupOption,
    callback: LookupCallback
  ): void => {
    const entries = hosts.map((address) => ({
      address,
      family: isIP(address) || 4,
    }));
    if (options?.all) callback(null, entries);
    else callback(null, entries[0].address, entries[0].family);
  };

  return new Promise<Response>((resolve, reject) => {
    const request: ClientRequest = (isHttps ? httpsRequest : httpRequest)(
      {
        hostname: target.hostname,
        port: target.port || (isHttps ? 443 : 80),
        path: `${target.pathname}${target.search}`,
        method: "POST",
        headers: {
          ...headers,
          "Content-Length": String(Buffer.byteLength(body)),
        },
        lookup: lookup as unknown as import("node:net").LookupFunction,
        signal,
      },
      (res) => resolve(toResponse(res))
    );

    request.setTimeout(timeoutMs, () => {
      request.destroy(new Error("Upstream request timed out."));
    });
    request.on("error", reject);
    request.end(body);
  });
}
