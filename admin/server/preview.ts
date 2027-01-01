import { createServer, type Plugin } from "vite";
import type { Content } from "../../content-check/schema.ts";
import { contentPlugin } from "../../vite.config.ts";
import { Files } from "./files.ts";
import { mediaPath } from "./media.ts";

// Runs in the preview document only, before React starts.
const settings = `
if (typeof window !== "undefined") {
 const url=new URL(location.href);
 const english=url.pathname.startsWith("/en/");

 localStorage.setItem("dil", english || url.searchParams.get("previewLanguage")==="en"?"en":"tr");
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
          if (path === "/en/") {
            url.searchParams.set("previewLanguage", "en");
            res.writeHead(302, { Location: "/" + url.search });
            res.end();
            return;
          }
          next();
        } catch {
          deny();
        }
      });
    },
  };
  const server = await createServer({
    root: files.root,
    plugins: [preview, contentPlugin(() => content)],
    server: {
      host: "127.0.0.1",
      port: 0,
      cors: false,
      open: false,
      fs: { strict: true, deny: ["**/admin/**", "**/.env*", "**/.git/**", "**/*.{crt,pem}", "**/src/content/data/**"] },
      watch: { ignored: ["**/admin/drafts/**", "**/src/content/data/**"] },
    },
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
      content = next;
      for (const env of Object.values(server.environments)) env.moduleGraph.invalidateAll();
      server.ws.send({ type: "full-reload", path: "*" });
    },
    close: () => server.close(),
  };
}
