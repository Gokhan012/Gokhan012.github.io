// The contract between the admin server (admin/server) and its page (admin/ui). Changed only together with the
// conductor. Every request goes to the address the server was opened at and carries the header `x-admin-token`.
// Answers are JSON. Errors have the shape `Failure`; `message` is Turkish and can be shown as it is.

/** The content files by name, for example "projects" for src/content/data/projects.json. */
export type ContentName =
  "site" | "texts" | "projects" | "experience" | "skills" | "phone" | "laptop" | "labels" | "questions";
export type Content = Record<ContentName, unknown>;

/**
 * One thing that is wrong. A gap is only a field the schema wants in both languages; a CV for one language is none.
 * `path` is made for finding the field: ["projects", 2, "name", "en"].
 */
export interface Problem {
  /** error: cannot be saved. gap: one language is missing; can be saved, but not sent. */
  kind: "error" | "gap";
  path: readonly (string | number)[];
  message: string;
}

export interface MediaFile {
  /** Address on the site, "/media/name.webp". The name is made by the server. */
  src: string;
  kind: "image" | "video" | "pdf";
  bytes: number;
  width?: number;
  height?: number;
  /** Entries that use it, as readable Turkish names. Empty: nobody uses it. */
  usedBy: readonly string[];
  /** Only on this computer, with the drafts. Its `src` starts with "/taslak-media/", which only the preview serves. */
  draft: boolean;
}

/** A project, certificate, skill or experience that only exists on this computer. */
export interface Draft {
  id: string;
  list: "projects" | "certificates" | "experience" | "skills";
  entry: unknown;
  /** Time of the last save, empty for a draft that was never saved. Sent back with every request about the draft; 409 when another window saved since then. */
  changed: string;
}

export interface State {
  content: Content;
  /** Stands for the files as they were read. Sent back when saving, so changes made elsewhere are not lost. */
  version: string;
  /** JSON schema of every content file, with Turkish titles, limits and `multiline`, for building the forms. */
  schema: Record<ContentName, unknown>;
  problems: readonly Problem[];
  media: readonly MediaFile[];
  drafts: readonly Draft[];
  /**
   * Address of the live preview, another port of 127.0.0.1. The paths are those of the site: "/", "/en/",
   * "/projeler/<slug>/", "/en/projects/<slug>/". With `?gece=0` or `?gece=1` the preview server sets day or night before
   * the page starts; the site itself does not know this parameter. After PUT /api/preview and after saving, the open
   * page reloads by itself and keeps its place.
   */
  preview: string;
  /** Saved changes that were not sent yet. */
  unsent: boolean;
  /** Always false until task 1.8 is done. There is no request behind it. */
  canPublish: false;
  cannotPublishBecause: string;
}

/** What changed since the last time it was sent, in words a person can read. */
export interface Change {
  /** For example "Projeler › CrewUp › Açıklama (İngilizce)". */
  place: string;
  before: string;
  after: string;
}

/** Sending takes a minute or two; the page asks for this every second. */
export interface Job {
  id: string;
  steps: readonly { name: string; state: "waiting" | "running" | "done" | "failed"; detail?: string }[];
  finished: boolean;
  /** What went wrong, in Turkish, when a step failed. */
  error?: string;
  /** Short name of the commit that was pushed. */
  commit?: string;
}

export interface Version {
  commit: string;
  date: string;
  summary: string;
  /** What it changed, in words: ["Projeler", "Profil"]. */
  places: readonly string[];
}

/** Method and path, what is sent, what comes back. */
export interface Api {
  "GET /api/state": { send: undefined; get: State };
  /** Checks unsaved content and shows it in the preview. Writes nothing into the project. */
  "PUT /api/preview": { send: { content: Content }; get: { problems: readonly Problem[] } };
  /** "Kaydet". 409 when the files were changed elsewhere, 422 with `problems` when something is wrong. */
  "POST /api/save": { send: { content: Content; version: string }; get: { version: string; problems: readonly Problem[] } };
  /**
   * The body is the file itself. Query: `name`, and `understood=1` for a PDF after the warning was confirmed.
   * `draft=1` keeps the file with the drafts on this computer.
   */
  "POST /api/upload": { send: Blob; get: { file: MediaFile; removed: string } };
  "POST /api/media/delete": { send: { src: string }; get: { media: readonly MediaFile[] } };
  "PUT /api/drafts": { send: Draft; get: { drafts: readonly Draft[] } };
  "POST /api/drafts/delete": { send: { id: string; changed: string }; get: { drafts: readonly Draft[] } };
  /** "Siteye ekle": moves the entry and its files to the public data, as saved content. */
  "POST /api/drafts/publish": { send: { id: string; changed: string; version: string }; get: State };
  "GET /api/changes": { send: undefined; get: { changes: readonly Change[]; files: readonly string[] } };
  /** "Gönder": check, build, commit, push of `develop`. While one is running, a second one gets 409. */
  "POST /api/send": { send: { version: string }; get: Job };
  "GET /api/job": { send: undefined; get: Job | null };
  "GET /api/history": { send: undefined; get: readonly Version[] };
  /** Brings back the content of an earlier version as a new commit. It is pushed with the next "Gönder". */
  "POST /api/restore": { send: { commit: string; version: string }; get: State };
}

export interface Failure {
  message: string;
  problems?: readonly Problem[];
}
