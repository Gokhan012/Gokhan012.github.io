import { realpathSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer, type Plugin } from "vite";
import type { Content } from "../../content-check/schema.ts";
import { siteConfig } from "../../vite.config.ts";
import { Files } from "./files.ts";
import { mediaPath } from "./media.ts";

// Runs in the preview document only, before React starts.
const settings = `
if (typeof window !== "undefined") {
 const url=new URL(location.href);
 const english=url.pathname.startsWith("/en/");

 localStorage.setItem("dil", english?"en":"tr");
 const night=url.searchParams.get("gece");
 if(night==="0"||night==="1")localStorage.setItem("gece",night==="1"?"1":"");
 const key="preview-scroll:"+url.pathname;
 addEventListener("pagehide",()=>sessionStorage.setItem(key,String(scrollY)));
 const saved=sessionStorage.getItem(key);
 if(saved!==null) {
   sessionStorage.removeItem(key);
   addEventListener("load",()=>requestAnimationFrame(()=>scrollTo(0,Number(saved))),{once:true});
 }
}
`;
export interface Preview {
  origin: string;
  update(content: Content): void;
  close(): Promise<void>;
}

export async function startPreview(files: Files, panel: string): Promise<Preview> {
  let content = files.snapshot().content as Content;
  // A page is put together from many modules. Changing the content in the middle of that would mix old and new ones, so
  // pages and changes take turns.
  let rendering = 0;
  let change: (() => void) | undefined;
  const waiting: (() => void)[] = [];
  const settle = () => {
    if (rendering || !change) return;
    const apply = change;
    change = undefined;
    apply();
    for (const go of waiting.splice(0)) go();
  };

  const preview: Plugin = {
    name: "local-preview",
    enforce: "pre",
    transform(code, id) {
      if (id.endsWith("/src/root.tsx")) return settings + code;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const host = "127.0.0.1:" + req.socket.localPort;
        const deny = () => {
          res.statusCode = 403;
          res.end();
        };
        if (req.headers.host !== host || !["GET", "HEAD"].includes(req.method ?? "")) return deny();
        res.setHeader("Content-Security-Policy", "frame-ancestors " + panel);
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Referrer-Policy", "no-referrer");
        try {
          const url = new URL(req.url ?? "/", "http://" + host);
          const path = decodeURIComponent(url.pathname);
          if (
            url.host !== host ||
            path.includes("\\") ||
            /(^|\/)(api|admin|\.git|\.env|content\/data)(\/|$)/i.test(path)
          )
            return deny();
          if (path.startsWith("/taslak-media/") || path.startsWith("/media/")) {
            const { dir, name, type } = mediaPath(path);
            const bytes = files.read(dir, name);
            res.setHeader("Content-Type", type);
            res.setHeader("Cache-Control", "no-store");
            res.end(bytes);
            return;
          }
          const isPage = path.endsWith("/") || path.endsWith(".data") || /^\/(en|projeler)(\/[^.]*)?$/.test(path);
          if (!isPage) {
            next();
            return;
          }
          const render = () => {
            // Gone while it waited: it would never say that it is over.
            if (res.closed || res.destroyed) return;
            rendering++;
            res.once("close", () => {
              rendering--;
              settle();
            });
            next();
          };
          if (change) waiting.push(render);
          else render();
        } catch {
          deny();
        }
      });
    },
  };
  // Only what visitors see.
  process.env.DEV_ROUTES = "0";
  const config = siteConfig(() => content, files.folder("public/media"));
  const server = await createServer({
    ...config,
    configFile: fileURLToPath(new URL("./preview.config.ts", import.meta.url)),
    root: files.root,
    plugins: [preview, ...(config.plugins ?? [])],
    // The packages may be linked from another folder.
    server: { fs: { allow: [files.root, realpathSync(join(files.root, "node_modules"))] } },
  });
  await server.listen();
  const address = server.httpServer?.address();
  if (!address || typeof address === "string") {
    await server.close();
    throw new Error("Önizleme başlatılamadı.");
  }
  return {
    origin: "http://127.0.0.1:" + address.port,
    update(next) {
      change = () => {
        if (JSON.stringify(next) === JSON.stringify(content)) return;
        content = next;
        for (const env of Object.values(server.environments)) env.moduleGraph.invalidateAll();
        server.ws.send({ type: "full-reload", path: "*" });
      };
      settle();
    },
    close: () => server.close(),
  };
}
