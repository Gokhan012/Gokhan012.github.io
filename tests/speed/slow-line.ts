import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

import type { CDPSession } from "@playwright/test";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};
const TEXT = new Set([".html", ".js", ".css", ".json", ".txt", ".svg"]);

/** Serves a build and compresses text as GitHub Pages does. */
export async function serveCompressed(folder: string) {
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
    const file = join(resolve(folder), extname(path) ? path : join(path, "index.html"));
    readFile(file).then(
      (body) => {
        const type = extname(file);
        const headers: Record<string, string> = {
          "content-type": TYPES[type] ?? "application/octet-stream",
          "cache-control": "max-age=600",
        };
        if (TEXT.has(type)) headers["content-encoding"] = "gzip";
        response.writeHead(200, headers).end(TEXT.has(type) ? gzipSync(body, { level: 6 }) : body);
      },
      () => response.writeHead(404).end(),
    );
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/` };
}

/** 1.6 Mbit/s, 150 ms and a processor that is four times slower, as Lighthouse does for phones. */
export async function slowDown(session: CDPSession) {
  await session.send("Network.enable");
  await session.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
}
