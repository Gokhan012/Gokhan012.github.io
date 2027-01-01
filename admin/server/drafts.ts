import { z } from "zod";
import type { Content, Draft } from "../api.ts";
import { formSchema } from "../../content-check/schema.ts";
import { badPath, conflict, Failure, Files, draftsDir, privateDir, publicDir, json, parseJson } from "./files.ts";
import { mediaPath, references } from "./media.ts";

export const draftId = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/);
const draftSchema = z.strictObject({
  id: draftId,
  list: z.enum(["projects", "certificates", "experience", "skills"]),
  changed: z.string(),
  entry: z.record(z.string(), z.unknown()),
});
interface Shape {
  type?: string;
  properties?: Record<string, Shape>;
  items?: Shape;
  prefixItems?: Shape[];
}

// Drafts may be incomplete, but never introduce keys outside the contract.
function fields(value: unknown, shape: Shape | undefined, path: string) {
  if (!shape) throw new Failure(422, path + ": Bilinmeyen taslak alanı.");
  if (Array.isArray(value) && shape.type === "array") {
    value.forEach((v: unknown, i) => fields(v, shape.items ?? shape.prefixItems?.[i], path + "[" + i + "]"));
  } else if (value && typeof value === "object" && !Array.isArray(value) && shape.properties) {
    for (const [key, child] of Object.entries(value)) {
      fields(child, Object.hasOwn(shape.properties, key) ? shape.properties[key] : undefined, path + "." + key);
    }
  } else if (typeof value !== shape.type && !(shape.type === "integer" && Number.isSafeInteger(value))) {
    throw new Failure(422, path + ": Alanın türü geçersiz.");
  }
}
function readDraft(value: unknown): Draft {
  const result = draftSchema.safeParse(value);
  if (!result.success) throw new Failure(422, "Taslak biçimi geçersiz.");
  const { entry, list } = result.data;
  const shapes = (formSchema as Shape).properties;
  fields(
    entry,
    (list === "certificates" ? shapes?.site?.properties?.profile?.properties?.certificates : shapes?.[list])?.items,
    list,
  );
  return result.data;
}
export function drafts(files: Files) {
  return files.list(draftsDir).map((name) => {
    const draft = readDraft(parseJson(files.read(draftsDir, name).toString()));
    if (name !== draft.id + ".json") throw badPath();
    return draft;
  });
}
/** `changed` tells which state of the draft a window has seen. Another window may have saved since then. */
function sameDraft(files: Files, id: string, changed: string) {
  // Empty: made in that window and never saved. So a draft that was deleted does not come back by accident.
  const saved = drafts(files).find((d) => d.id === id);
  if ((saved?.changed ?? "") !== changed) throw conflict();
}
export function deleteDraft(files: Files, id: string, changed: string) {
  sameDraft(files, id, changed);
  if (changed) files.remove(draftsDir, id + ".json");
}
export function saveDraft(files: Files, value: unknown) {
  const draft = readDraft(value);
  sameDraft(files, draft.id, draft.changed);
  for (const src of references(draft.entry, "").keys()) {
    const { dir, name } = mediaPath(src);
    files.path(dir, name);
  }
  files.write(draftsDir, draft.id + ".json", json({ ...draft, changed: new Date().toISOString() }));
}
export function publishDraft(files: Files, id: string, changed: string, version: string) {
  sameDraft(files, id, changed);
  const { content } = files.snapshot(version);
  const all = drafts(files);
  const item = all.find((d) => d.id === id);
  if (!item) throw new Failure(404, "Taslak bulunamadı.");
  const copied: string[] = [];
  const entry = JSON.parse(JSON.stringify(item.entry), (_k: string, value: unknown) => {
    if (typeof value !== "string" || !value.startsWith("/taslak-media/")) return value;
    const { name } = mediaPath(value);
    if (!copied.includes(name)) copied.push(name);
    return "/media/" + name;
  }) as unknown;
  const list =
    item.list === "certificates"
      ? (content.site as { profile: { certificates: unknown[] } }).profile.certificates
      : (content[item.list] as unknown[]);
  // "Siteye ekle" means that visitors see it.
  list.push(entry && typeof entry === "object" && "visible" in entry ? { ...entry, visible: true } : entry);
  const added: string[] = [];
  try {
    for (const name of copied) {
      if (files.list(publicDir).includes(name)) {
        if (!files.read(privateDir, name).equals(files.read(publicDir, name)))
          throw new Failure(409, "Aynı adlı dosya değişti.");
      } else {
        files.write(publicDir, name, files.read(privateDir, name));
        added.push(name);
      }
    }
    files.save(content, version);
  } catch (error) {
    for (const name of added) files.remove(publicDir, name);
    throw error;
  }
  files.remove(draftsDir, id + ".json");
  for (const name of copied)
    if (!all.some((d) => d.id !== id && references(d.entry, "").has("/taslak-media/" + name)))
      files.remove(privateDir, name);
}

/** Check drafts against their own folder without copying anything into the public site. */
export function previewProblems(files: Files, content: Content) {
  const draftPaths = new Set<string>();
  function map(node: unknown, path: string): unknown {
    if (typeof node === "string" && node.startsWith("/taslak-media/")) {
      const { name } = mediaPath(node);
      // The check below says at the field if the file is not there.
      draftPaths.add(path);
      return "/media/" + name;
    }
    if (Array.isArray(node)) return node.map((v: unknown, i) => map(v, path + "[" + i + "]"));
    if (node && typeof node === "object")
      return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, map(v, path ? path + "." + k : k)]));
    return node;
  }
  const normalized = map(content, "");
  const problems = files.problems(normalized);
  if (!draftPaths.size) return problems;
  const privateProblems = files.problems(normalized, files.folder(privateDir));
  const fromDraft = (p: (typeof problems)[number]) =>
    draftPaths.has(p.path.map((key, i) => (typeof key === "number" ? "[" + key + "]" : (i ? "." : "") + key)).join(""));
  return [...problems.filter((p) => !fromDraft(p)), ...privateProblems.filter(fromDraft)];
}
