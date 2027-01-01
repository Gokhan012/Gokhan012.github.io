import type { Content, ContentName, Problem } from "../../api.ts";
import { readablePath } from "./labels.ts";
import { isLocalizedSchema, type JsonSchema } from "./schema.ts";

export type MenuId =
  | "profile"
  | "projects"
  | "experience"
  | "skills"
  | "sections"
  | "phone"
  | "laptop"
  | "labels"
  | "texts"
  | "media"
  | "drafts"
  | "history";

export interface MenuEntry {
  id: MenuId;
  label: string;
  contentFile?: ContentName;
}

export const MENU_ENTRIES: readonly MenuEntry[] = [
  { id: "profile", label: "Profil", contentFile: "site" },
  { id: "projects", label: "Projeler", contentFile: "projects" },
  { id: "experience", label: "Deneyim ve eğitim", contentFile: "experience" },
  { id: "skills", label: "Yetenekler", contentFile: "skills" },
  { id: "sections", label: "Bölümler", contentFile: "site" },
  { id: "phone", label: "Telefon ekranı", contentFile: "phone" },
  { id: "laptop", label: "Laptop ekranı", contentFile: "laptop" },
  { id: "labels", label: "Sahne etiketleri", contentFile: "labels" },
  { id: "texts", label: "Diğer yazılar", contentFile: "texts" },
  { id: "media", label: "Dosyalar" },
  { id: "drafts", label: "Taslaklar" },
  { id: "history", label: "Geçmiş" },
];

export const SECTION_NAMES: Record<string, string> = {
  hak: "Hakkımda",
  projeler: "Projeler",
  yetenek: "Yetenekler",
  deneyim: "Deneyim ve eğitim",
  iletisim: "İletişim",
};

export type PathSegment = string | number;

export function pathKey(path: readonly PathSegment[]): string {
  return path.map(String).join(".");
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True when `value` is a bilingual `{ tr, en }` string pair. */
export function isLocalizedValue(value: unknown): value is { tr: string; en: string } {
  if (!isRecord(value)) return false;
  const keys = Object.keys(value);
  return keys.length === 2 && typeof value.tr === "string" && typeof value.en === "string";
}

export function getAtPath(root: unknown, path: readonly PathSegment[]): unknown {
  let cur = root;
  for (const seg of path) {
    if (Array.isArray(cur) && typeof seg === "number") {
      cur = cur[seg];
    } else if (isRecord(cur) && typeof seg === "string") {
      cur = cur[seg];
    } else {
      return undefined;
    }
  }
  return cur;
}

/** Returns a shallowly cloned tree with `value` written at `path`. */
export function setAtPath<T>(root: T, path: readonly PathSegment[], value: unknown): T {
  if (path.length === 0) return value as T;
  const [head, ...rest] = path;
  if (head === undefined) return root;
  if (Array.isArray(root) && typeof head === "number") {
    const copy = [...root];
    copy[head] = setAtPath(copy[head], rest, value);
    return copy as T;
  }
  if (isRecord(root) && typeof head === "string") {
    return { ...root, [head]: setAtPath(root[head], rest, value) } as T;
  }
  return root;
}

/** Maps a content path (e.g. `["site", "profile", ...]`) to its sidebar menu item. */
export function menuForPath(path: readonly PathSegment[]): MenuId {
  const file = path[0];
  if (file === "site") {
    return path[1] === "sections" || path[1] === "quickOrder" || path[1] === "skillOrder" || path[1] === "slideOrder"
      ? "sections"
      : "profile";
  }
  if (file === "projects") return "projects";
  if (file === "experience") return "experience";
  if (file === "skills") return "skills";
  if (file === "phone") return "phone";
  if (file === "laptop" || file === "questions") return "laptop";
  if (file === "labels") return "labels";
  return "texts";
}

/** Normalizes a problem/search path to the DOM `data-field-path` target and menu/project index. */
export function targetForPath(path: readonly PathSegment[]): {
  menu: MenuId;
  projectIndex?: number | undefined;
  fieldPath: string;
} {
  const menu = menuForPath(path);
  const projectIndex = menu === "projects" && typeof path[1] === "number" ? path[1] : undefined;
  // The two CVs are two fields; everywhere else both languages are one.
  const trimmed =
    path.length >= 2 && path[path.length - 2] !== "cv" && (path[path.length - 1] === "tr" || path[path.length - 1] === "en")
      ? path.slice(0, -1)
      : path;
  return { menu, projectIndex, fieldPath: pathKey(trimmed) };
}

/** Maps a server `Problem` to a navigable UI target. */
export function targetForProblem(problem: Problem): {
  menu: MenuId;
  projectIndex?: number | undefined;
  fieldPath: string;
  message: string;
  kind: Problem["kind"];
} {
  return { ...targetForPath(problem.path), message: problem.message, kind: problem.kind };
}

/** Collects every changed leaf path between `saved` and `current`, plus dirty menu IDs. */
export function computeDirtyState(saved: Content, current: Content): {
  dirtyPaths: Set<string>;
  dirtyMenus: Set<MenuId>;
  hasChanges: boolean;
} {
  const dirtyPaths = new Set<string>();
  const dirtyMenus = new Set<MenuId>();

  const walk = (a: unknown, b: unknown, path: PathSegment[]) => {
    if (Object.is(a, b)) return;
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) {
        dirtyPaths.add(pathKey(path));
        dirtyMenus.add(menuForPath(path));
      }
      const len = Math.max(a.length, b.length);
      for (let i = 0; i < len; i++) walk(a[i], b[i], [...path, i]);
      return;
    }
    if (isRecord(a) && isRecord(b)) {
      const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
      for (const k of keys) walk(a[k], b[k], [...path, k]);
      return;
    }
    dirtyPaths.add(pathKey(path));
    if (path.length >= 2 && (path[path.length - 1] === "tr" || path[path.length - 1] === "en")) {
      dirtyPaths.add(pathKey(path.slice(0, -1)));
    }
    dirtyMenus.add(menuForPath(path));
  };

  for (const key of Object.keys(current) as ContentName[]) {
    walk(saved[key], current[key], [key]);
  }

  return { dirtyPaths, dirtyMenus, hasChanges: dirtyPaths.size > 0 };
}

export interface MissingLanguageReport {
  total: number;
  byMenu: Record<MenuId, number>;
  /** Keyed by localized-object path (e.g. "projects.0.name"), value says which side is missing. */
  missingByPath: Map<string, "tr" | "en">;
}

function schemaAt(rootSchema: JsonSchema | undefined, path: readonly PathSegment[]): JsonSchema | undefined {
  let cur: JsonSchema | undefined = rootSchema;
  for (const seg of path) {
    if (!cur) return undefined;
    if (typeof seg === "number") {
      cur = cur.prefixItems?.[seg] ?? cur.items;
    } else if (cur.properties && seg in cur.properties) {
      cur = cur.properties[seg];
    } else if (cur.additionalProperties && typeof cur.additionalProperties === "object") {
      cur = cur.additionalProperties;
    } else {
      return undefined;
    }
  }
  return cur;
}

/**
 * Counts every bilingual `{ tr, en }` field that the schema requires in both languages
 * where exactly one language is filled and the other is empty.
 * Fields marked `optional: true` in the schema (such as CV per language) are never counted.
 */
export function countMissingTranslations(
  content: Content,
  schemas?: Partial<Record<ContentName, JsonSchema>>,
): MissingLanguageReport {
  const byMenu: Record<MenuId, number> = {
    profile: 0,
    projects: 0,
    experience: 0,
    skills: 0,
    sections: 0,
    phone: 0,
    laptop: 0,
    labels: 0,
    texts: 0,
    media: 0,
    drafts: 0,
    history: 0,
  };
  const missingByPath = new Map<string, "tr" | "en">();
  let total = 0;

  const walk = (node: unknown, file: ContentName, relPath: PathSegment[]) => {
    if (isLocalizedValue(node)) {
      const nodeSchema = schemaAt(schemas?.[file], relPath);
      if (nodeSchema?.optional || nodeSchema?.perLanguage) return;
      if (nodeSchema && !isLocalizedSchema(nodeSchema)) return;

      const trHas = node.tr.trim().length > 0;
      const enHas = node.en.trim().length > 0;
      if (trHas !== enHas) {
        const missing = trHas ? "en" : "tr";
        const fullPath: PathSegment[] = [file, ...relPath];
        missingByPath.set(pathKey(fullPath), missing);
        byMenu[menuForPath(fullPath)] += 1;
        total += 1;
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, i) => {
        walk(item, file, [...relPath, i]);
      });
      return;
    }
    if (isRecord(node)) {
      for (const [k, v] of Object.entries(node)) {
        walk(v, file, [...relPath, k]);
      }
    }
  };

  for (const key of Object.keys(content) as ContentName[]) {
    walk(content[key], key, []);
  }

  return { total, byMenu, missingByPath };
}

export interface SearchHit {
  menu: MenuId;
  path: readonly PathSegment[];
  fieldPath: string;
  projectIndex?: number | undefined;
  label: string;
  snippet: string;
}

/** Case-insensitive search across all visible strings in `content` (skipping internal `id` fields). */
export function searchContentTexts(
  content: Content,
  rawQuery: string,
  limit = 30,
  schemas?: Partial<Record<ContentName, JsonSchema>>,
): SearchHit[] {
  const query = rawQuery.trim().toLocaleLowerCase("tr-TR");
  if (query.length < 2) return [];
  const hits: SearchHit[] = [];

  const walk = (node: unknown, path: PathSegment[]) => {
    if (hits.length >= limit) return;
    if (path[path.length - 1] === "id") return;
    if (typeof node === "string") {
      if (node.toLocaleLowerCase("tr-TR").includes(query)) {
        const target = targetForPath(path);
        hits.push({
          menu: target.menu,
          path,
          fieldPath: target.fieldPath,
          projectIndex: target.projectIndex,
          label: readablePath(path, schemas && { properties: schemas }),
          snippet: node.length > 90 ? `${node.slice(0, 90)}…` : node,
        });
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((item, i) => {
        walk(item, [...path, i]);
      });
      return;
    }
    if (isRecord(node)) {
      for (const [k, v] of Object.entries(node)) {
        walk(v, [...path, k]);
      }
    }
  };

  for (const key of Object.keys(content) as ContentName[]) {
    walk(content[key], [key]);
  }
  return hits;
}
