import { existsSync } from "node:fs";
import { join, extname } from "node:path";
import { build } from "vite";

const mime: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
export type Assets = Map<string, { type: string; body: Buffer }>;
export async function panelAssets(root: string): Promise<Assets> {
  const dir = join(root, "admin/ui");
  const assets: Assets = new Map();
  if (!existsSync(join(dir, "index.html"))) {
    assets.set("/", {
      type: mime[".html"] ?? "",
      body: Buffer.from(
        "<!doctype html><html lang=tr><meta charset=utf-8><title>Yönetim</title><p>Yönetim sayfası bu dalda henüz yok.</p></html>",
      ),
    });
    return assets;
  }
  const previous = process.env.NODE_ENV;
  const result = await build({
    configFile: false,
    root: dir,
    base: "/",
    publicDir: false,
    build: { write: false },
    logLevel: "warn",
  }).finally(() => {
    // Vite defaults NODE_ENV to production during build. The preview needs the dev runtime.
    if (previous === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous;
  });
  for (const bundle of Array.isArray(result) ? result : [result]) {
    if (!("output" in bundle)) continue;
    for (const part of bundle.output) {
      const path = part.fileName === "index.html" ? "/" : "/" + part.fileName;
      assets.set(path, {
        type: mime[extname(part.fileName)] ?? "application/octet-stream",
        body: Buffer.from(part.type === "chunk" ? part.code : part.source),
      });
    }
  }
  return assets;
}
