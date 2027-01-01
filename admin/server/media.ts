import { randomUUID } from "node:crypto";
import sharp from "sharp";
import type { MediaFile, Content, Draft } from "../api.ts";
import { badPath, Failure, Files, privateDir, publicDir } from "./files.ts";

export const uploadLimit = 100 * 1024 * 1024;
export const types: Record<string, string> = {
  webp: "image/webp",
  mp4: "video/mp4",
  webm: "video/webm",
  pdf: "application/pdf",
};

export function mediaPath(src: string) {
  const match = /^\/(media|taslak-media)\/([\w-]+\.(webp|mp4|webm|pdf))$/.exec(src);
  if (!match) throw badPath();
  const draft = match[1] === "taslak-media";
  return {
    dir: draft ? privateDir : publicDir,
    name: String(match[2]),
    type: types[String(match[3])] ?? "",
    draft,
  } as const;
}

export function references(value: unknown, place: string, uses = new Map<string, Set<string>>()) {
  if (typeof value === "string" && /^\/(taslak-)?media\//.test(value)) {
    const names = uses.get(value) ?? new Set<string>();
    names.add(place);
    uses.set(value, names);
  } else if (Array.isArray(value)) {
    for (const item of value as unknown[]) {
      const entry = item as { name?: { tr?: string }; title?: { tr?: string }; id?: string };
      references(item, place + " › " + (entry?.name?.tr || entry?.title?.tr || entry?.id || "Öğe"), uses);
    }
  } else if (value && typeof value === "object") {
    for (const child of Object.values(value)) references(child, place, uses);
  }
  return uses;
}

export async function inspectMedia(files: Files, src: string, usedBy: string[] = []): Promise<MediaFile> {
  const { dir, name, draft, type } = mediaPath(src);
  const bytes = files.read(dir, name);
  const base = { src, draft, bytes: bytes.length, usedBy };
  if (type === "image/webp") {
    const { width, height } = await sharp(bytes).metadata();
    return { ...base, kind: "image", width, height };
  }
  return { ...base, kind: type === "application/pdf" ? "pdf" : "video" };
}

export async function inventory(files: Files, content: Content, drafts: Draft[]) {
  const uses = references(content.site, "Profil");
  references(content.projects, "Projeler", uses);
  for (const draft of drafts) references(draft.entry, "Taslak › " + draft.id, uses);
  const items: MediaFile[] = [];
  for (const dir of [publicDir, privateDir] as const)
    for (const name of files.list(dir)) {
      const src = (dir === publicDir ? "/media/" : "/taslak-media/") + name;
      items.push(await inspectMedia(files, src, [...(uses.get(src) ?? [])]));
    }
  return items;
}

function videoFormat(bytes: Buffer) {
  if (
    bytes.length >= 32 &&
    bytes.subarray(4, 8).toString() === "ftyp" &&
    /^(isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(bytes.subarray(8, 12).toString())
  ) {
    let movie = false,
      data = false;
    for (let offset = 0; offset < bytes.length;) {
      if (offset + 8 > bytes.length) return;
      const size = bytes.readUInt32BE(offset) || bytes.length - offset;
      if (size < 8 || offset + size > bytes.length) return;
      const tag = bytes.subarray(offset + 4, offset + 8).toString();
      if (tag === "moov" && bytes.subarray(offset + 8, offset + size).includes("vide")) movie = true;
      if (tag === "mdat" && size > 8) data = true;
      offset += size;
    }
    if (movie && data) return "mp4";
  }
  if (
    bytes.length > 32 &&
    bytes.readUInt32BE(0) === 0x1a45dfa3 &&
    bytes.subarray(0, 1024).includes(Buffer.from("4282847765626d", "hex")) &&
    bytes.includes(Buffer.from("18538067", "hex")) &&
    /V_(VP8|VP9|AV1)/.test(bytes.subarray(0, 1048576).toString("latin1"))
  )
    return "webm";
}

export async function upload(files: Files, bytes: Buffer, draft: boolean, understood: boolean) {
  if (!bytes.length || bytes.length > uploadLimit) throw new Failure(413, "Dosya boş veya 100 MB sınırını aşıyor.");
  let ext = videoFormat(bytes);
  let removed = "Video olduğu gibi saklandı. Üst verileri ve konum bilgileri silinmedi.";
  if (/^%PDF-\d\.\d/.test(bytes.subarray(0, 8).toString()) && bytes.subarray(-1024).includes("%%EOF")) {
    if (!understood) throw new Failure(422, "PDF üst verileri korunur. Önce uyarıyı onaylayın.");
    ext = "pdf";
    removed = "PDF olduğu gibi saklandı. Üst verileri ve içeriği silinmedi.";
  } else if (!ext) {
    try {
      const image = sharp(bytes, { limitInputPixels: 50_000_000, failOn: "error" });
      const meta = await image.metadata();
      if (!["jpeg", "png", "webp"].includes(meta.format) && !(meta.format === "heif" && meta.compression === "av1"))
        throw badPath();
      bytes = await image
        .autoOrient()
        .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
        .webp()
        .toBuffer();
    } catch {
      throw new Failure(422, "Geçerli JPEG, PNG, WebP, AVIF, MP4, WebM veya PDF dosyası seçin.");
    }
    ext = "webp";
    removed = "Görsel yönü düzeltildi ve WebP olarak kaydedildi. EXIF, GPS ve diğer üst veriler taşınmadı.";
  }
  const name = randomUUID() + "." + ext;
  files.write(draft ? privateDir : publicDir, name, bytes);
  return { file: await inspectMedia(files, (draft ? "/taslak-media/" : "/media/") + name), removed };
}
