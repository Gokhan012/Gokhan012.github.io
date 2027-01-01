import type { Api, Content, Draft, Failure, Job, MediaFile, Problem, State, Version } from "../api.ts";

export class ApiError extends Error {
  readonly status: number;
  readonly problems: readonly Problem[];

  constructor(message: string, status: number, problems: readonly Problem[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problems = problems;
  }
}

export interface UploadOptions {
  name: string;
  understood?: boolean;
  draft?: boolean;
}

export interface AdminClient {
  getState(): Promise<State>;
  putPreview(content: Content): Promise<Api["PUT /api/preview"]["get"]>;
  save(content: Content, version: string): Promise<Api["POST /api/save"]["get"]>;
  upload(file: Blob, options: UploadOptions): Promise<Api["POST /api/upload"]["get"]>;
  deleteMedia(src: string): Promise<readonly MediaFile[]>;
  saveDraft(draft: Draft): Promise<readonly Draft[]>;
  deleteDraft(id: string, changed: string): Promise<readonly Draft[]>;
  publishDraft(id: string, changed: string, version: string): Promise<State>;
  getChanges(): Promise<Api["GET /api/changes"]["get"]>;
  send(version: string): Promise<Job>;
  getJob(): Promise<Job | null>;
  getHistory(): Promise<readonly Version[]>;
  restore(commit: string, version: string): Promise<State>;
}

/**
 * The key of this start comes in the address (`#token=...`). It is taken out of there at once and kept for this tab only,
 * so the page can be reloaded.
 */
export function readSessionToken(): string {
  const fresh = new URLSearchParams(window.location.hash.slice(1)).get("token");
  if (fresh) {
    sessionStorage.setItem("token", fresh);
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }
  return fresh ?? sessionStorage.getItem("token") ?? "";
}

export function createHttpClient(token: string, baseUrl = ""): AdminClient {
  const request = async <T>(method: string, path: string, body?: unknown, isBinary = false): Promise<T> => {
    const headers: Record<string, string> = { "x-admin-token": token };
    if (body !== undefined && !isBinary) headers["content-type"] = "application/json";

    let res: Response;
    try {
      res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : isBinary ? (body as Blob) : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("Yönetim sunucusuna ulaşılamadı. Panelin açık olduğundan emin ol; yazdıkların kaybolmadı.", 0);
    }

    if (!res.ok) {
      let failure: Failure | undefined;
      try {
        failure = (await res.json()) as Failure;
      } catch {
        // Non-JSON error body
      }
      throw new ApiError(
        failure?.message ?? "Sunucu isteği kabul etmedi; yazdıkların kaybolmadı.",
        res.status,
        failure?.problems ?? [],
      );
    }

    return (await res.json()) as T;
  };

  return {
    getState: () => request("GET", "/api/state"),
    putPreview: (content) => request("PUT", "/api/preview", { content }),
    save: (content, version) => request("POST", "/api/save", { content, version }),
    upload: (file, { name, understood, draft }) => {
      const q = new URLSearchParams({ name });
      if (understood) q.set("understood", "1");
      if (draft) q.set("draft", "1");
      return request("POST", `/api/upload?${q.toString()}`, file, true);
    },
    deleteMedia: async (src) => (await request<Api["POST /api/media/delete"]["get"]>("POST", "/api/media/delete", { src })).media,
    saveDraft: async (draft) => (await request<Api["PUT /api/drafts"]["get"]>("PUT", "/api/drafts", draft)).drafts,
    deleteDraft: async (id, changed) => (await request<Api["POST /api/drafts/delete"]["get"]>("POST", "/api/drafts/delete", { id, changed })).drafts,
    publishDraft: (id, changed, version) => request("POST", "/api/drafts/publish", { id, changed, version }),
    getChanges: () => request("GET", "/api/changes"),
    send: (version) => request("POST", "/api/send", { version }),
    getJob: () => request("GET", "/api/job"),
    getHistory: () => request("GET", "/api/history"),
    restore: (commit, version) => request("POST", "/api/restore", { commit, version }),
  };
}
