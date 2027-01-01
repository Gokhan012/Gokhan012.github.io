import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import { once } from "node:events";
import { z } from "zod";
import type { Api, Content, State } from "../api.ts";
import { formSchema, type Content as Checked } from "../../content-check/schema.ts";
import { Files, Failure, parseJson } from "./files.ts";
import { deleteDraft, draftId, drafts, previewProblems, publishDraft, saveDraft } from "./drafts.ts";
import { Repository } from "./git.ts";
import { inventory, mediaPath, upload, uploadLimit } from "./media.ts";
import { panelAssets } from "./panel.ts";
import type { Preview } from "./preview.ts";

const content = z.custom<Content>((x) => !!x && typeof x === "object" && !Array.isArray(x));
const version = z.string().min(1);
const save = z.strictObject({ content, version });
const jsonLimit = 4 * 1024 * 1024;
async function readBody(req: IncomingMessage, limit: number) {
  const tooLarge = () => new Failure(413, "İstek boyutu sınırı aşıldı.");
  if (Number(req.headers["content-length"]) > limit) throw tooLarge();
  let length = 0;
  const parts: Buffer[] = [];
  for await (const part of req) {
    const chunk = part as Buffer;
    length += chunk.length;
    if (length > limit) throw tooLarge();
    parts.push(chunk);
  }
  return Buffer.concat(parts);
}

export async function startAdmin(root: string, makePreview: (files: Files, panel: string) => Promise<Preview>) {
  const files = new Files(root);
  const repo = new Repository(files);
  const assets = await panelAssets(root);
  const secret = randomBytes(32).toString("hex");
  /** Ends when the last request that writes is done. The next one waits for it. */
  let lastWrite: Promise<unknown> = Promise.resolve();
  let preview: Preview | undefined;
  let origin = "";
  const state = async (): Promise<State> => {
    const snap = files.snapshot();
    const local = drafts(files);
    return {
      ...snap,
      schema: formSchema.properties as State["schema"],
      problems: files.problems(snap.content),
      media: await inventory(files, snap.content, local),
      drafts: local,
      preview: preview?.origin ?? "",
      unsent: await repo.unsent(),
      canPublish: false,
      cannotPublishBecause: "Yayına alma adımı henüz hazır değil. Gönder, içeriği GitHub’a yollar; yayındaki siteyi değiştirmez.",
    };
  };
  async function api(key: keyof Api, url: URL, received: Buffer): Promise<Api[keyof Api]["get"]> {
    if (key === "POST /api/upload") {
      return upload(
        files,
        received,
        url.searchParams.get("draft") === "1",
        url.searchParams.get("understood") === "1",
      );
    }
    const body = key.startsWith("GET ") ? undefined : parseJson(received.toString());
    switch (key) {
      case "GET /api/state":
        return state();
      case "GET /api/job":
        return repo.job;
      case "GET /api/history":
        return repo.history();
      case "GET /api/changes":
        return repo.changes();
      case "POST /api/send":
        return repo.send(z.strictObject({ version }).parse(body).version);
      case "PUT /api/preview": {
        const input = z.strictObject({ content }).parse(body);
        const problems = previewProblems(files, input.content);
        if (!problems.some((p) => p.kind === "error")) preview?.update(input.content as Checked);
        return { problems };
      }
      case "POST /api/save": {
        const input = save.parse(body);
        const result = files.save(input.content, input.version);
        preview?.update(input.content as Checked);
        return result;
      }
      case "POST /api/media/delete": {
        const { src } = z.strictObject({ src: z.string() }).parse(body);
        const { dir, name } = mediaPath(src);
        const list = await inventory(files, files.snapshot().content, drafts(files));
        if (list.find((f) => f.src === src)?.usedBy.length)
          throw new Failure(409, "Önce dosyanın kullanıldığı alanları değiştir.");
        files.remove(dir, name);
        return { media: list.filter((f) => f.src !== src) };
      }
      case "PUT /api/drafts":
        saveDraft(files, body);
        return { drafts: drafts(files) };
      case "POST /api/drafts/delete": {
        const { id, changed } = z.strictObject({ id: draftId, changed: z.string() }).parse(body);
        deleteDraft(files, id, changed);
        return { drafts: drafts(files) };
      }
      case "POST /api/drafts/publish": {
        const input = z.strictObject({ id: draftId, changed: z.string(), version }).parse(body);
        publishDraft(files, input.id, input.changed, input.version);
        preview?.update(files.snapshot().content as Checked);
        return state();
      }
      case "POST /api/restore": {
        const input = z.strictObject({ commit: z.string(), version }).parse(body);
        await repo.restore(input.commit, input.version);
        preview?.update(files.snapshot().content as Checked);
        return state();
      }
      default:
        throw new Failure(404, "İşlem bulunamadı.");
    }
  }
  const server = createServer(async (req, res) => {
    const respond = (status: number, data: unknown) => {
      res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      res.end(JSON.stringify(data));
    };
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; frame-ancestors 'none'; frame-src ${preview?.origin ?? "'none'"}; img-src 'self' blob: data: ${preview?.origin ?? ""}; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'`,
    );
    try {
      if (!origin || req.headers.host !== origin.slice(7)) throw new Failure(403, "Adres geçersiz.");
      const url = new URL(req.url ?? "/", origin);
      if (url.origin !== origin) throw new Failure(403, "Adres geçersiz.");
      const write = req.method !== "GET";
      if (write && req.headers.origin !== origin) throw new Failure(403, "İstek kaynağı geçersiz.");
      const asset = assets.get(url.pathname);
      if (!write && asset) {
        res.writeHead(200, { "Content-Type": asset.type });
        res.end(asset.body);
        return;
      }
      const token = req.headers["x-admin-token"];
      if (
        typeof token !== "string" ||
        Buffer.byteLength(token) !== secret.length ||
        !timingSafeEqual(Buffer.from(token), Buffer.from(secret))
      )
        throw new Failure(403, "Oturum anahtarı geçersiz.");
      if (!preview) throw new Failure(503, "Önizleme hazırlanıyor.");
      const key = (req.method + " " + url.pathname) as keyof Api;
      // Received before its turn, so a slow upload does not keep the others waiting.
      const received = write ? await readBody(req, key === "POST /api/upload" ? uploadLimit : jsonLimit) : Buffer.alloc(0);
      const answer = () => {
        if (write && repo.job && !repo.job.finished)
          throw new Failure(409, "Gönderme sürüyor. Bitince yeniden dene; yazdıkların duruyor.");
        return api(key, url, received);
      };
      // The preview writes no file.
      if (!write || key === "PUT /api/preview") respond(200, await api(key, url, received));
      else {
        const turn = lastWrite.then(answer);
        lastWrite = turn.catch(() => undefined);
        respond(200, await turn);
      }
    } catch (error) {
      if (error instanceof Failure) respond(error.status, { message: error.message, problems: error.problems });
      else if (error instanceof z.ZodError) respond(422, { message: "İstek alanları eksik veya geçersiz." });
      else respond(500, { message: "İşlem tamamlanamadı. Dosyaları ve erişim izinlerini kontrol et." });
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Yönetim sunucusu başlatılamadı.");
  origin = "http://127.0.0.1:" + address.port;
  try {
    preview = await makePreview(files, origin);
  } catch (error) {
    server.close();
    throw error;
  }
  return {
    origin,
    url: origin + "/#token=" + secret,
    preview: preview.origin,
    async close() {
      server.close();
      server.closeAllConnections();
      await preview?.close();
    },
  };
}
