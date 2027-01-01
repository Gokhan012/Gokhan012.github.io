import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, relative, resolve, sep } from "node:path";

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};

/** Serves a folder on a free local port. `edit` may change a text file on its way, by its path in the folder. */
export async function serve(
  folder: string,
  edit?: (file: string, text: string) => string,
): Promise<{ url: string; close: () => void }> {
  const root = resolve(folder);
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? "/", "http://local").pathname);
    const named = resolve(root, `.${path}`);
    const file = extname(named) ? named : join(named, "index.html");
    if (!file.startsWith(root + sep)) {
      response.writeHead(403).end();
      return;
    }
    readFile(file).then(
      (body) => {
        const type = types[extname(file)] ?? "application/octet-stream";
        const name = relative(root, file).replaceAll(sep, "/");
        response.writeHead(200, { "content-type": type });
        response.end(edit && type.startsWith("text/") ? edit(name, body.toString("utf8")) : body);
      },
      () => response.writeHead(404).end(),
    );
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
