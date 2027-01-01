import type { Change, Content, Draft, Job, MediaFile, Problem, State, Version } from "../../api.ts";
import { ApiError, type AdminClient, type UploadOptions } from "../client.ts";
import { countMissingTranslations, isRecord } from "../logic/content.ts";
import { createInitialMockState, MOCK_HISTORY } from "./data.ts";

/**
 * Removable in-memory mock implementing `AdminClient`.
 * Used when `admin/server` is not running yet (e.g. `?mock=1` or Vite standalone dev).
 */
export function createMockClient(): AdminClient {
  let state: State = createInitialMockState();
  let versionNum = 1;
  let history: Version[] = structuredClone(MOCK_HISTORY);
  let activeJob: Job | null = null;
  let jobTick = 0;

  const computeProblems = (content: Content): Problem[] => {
    const gaps = countMissingTranslations(content);
    const problems: Problem[] = [];
    for (const [k, missingLang] of gaps.missingByPath) {
      problems.push({
        kind: "gap",
        path: k.split(".").map((s) => (/^\d+$/.test(s) ? Number(s) : s)),
        message: missingLang === "en" ? "İngilizcesi eksik" : "Türkçesi eksik",
      });
    }
    return problems;
  };

  return {
    async getState() {
      return structuredClone({ ...state, problems: computeProblems(state.content) });
    },

    async putPreview(content) {
      return { problems: computeProblems(content) };
    },

    async save(content, version) {
      if (new URLSearchParams(window.location.search).get("fail") === "save") {
        throw new ApiError(
          "Dosyalar bu panel dışında değiştirilmiş (409). Sayfayı yenileyip güncel halini alın; yazdıklarınız kaybolmadı.",
          409,
        );
      }
      if (version !== state.version) {
        throw new ApiError("Dosyalar başka bir yerde değişmiş (409). Önce güncel sürümü yükleyin.", 409);
      }
      versionNum += 1;
      const problems = computeProblems(content);
      state = {
        ...state,
        content: structuredClone(content),
        version: `mock-v${String(versionNum)}`,
        problems,
        unsent: true,
      };
      return { version: state.version, problems };
    },

    async upload(file: Blob, options: UploadOptions) {
      const lower = options.name.toLowerCase();
      const isPdf = lower.endsWith(".pdf");
      const isVideo = lower.endsWith(".mp4") || lower.endsWith(".webm");
      if (isPdf && !options.understood) {
        throw new ApiError("PDF yüklemeden önce herkese açık olma uyarısını onaylamalısınız.", 422);
      }
      const slug = options.name
        .replace(/\.[^.]+$/, "")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "") || "dosya";
      const ext = isPdf ? "pdf" : isVideo ? (lower.endsWith(".webm") ? "webm" : "mp4") : "webp";
      const prefix = options.draft ? "/drafts/" : "/media/";
      const mediaFile: MediaFile = {
        src: `${prefix}${slug}-${String(Date.now()).slice(-4)}.${ext}`,
        kind: isPdf ? "pdf" : isVideo ? "video" : "image",
        bytes: file.size || 24500,
        ...(isPdf || isVideo ? {} : { width: 1200, height: 750 }),
        usedBy: [],
      };
      if (!options.draft) {
        state = { ...state, media: [mediaFile, ...state.media] };
      }
      const removed = isPdf
        ? "PDF içindeki meta veriler (yazar adı, metin, telefon, adres) silinmedi; dosyanın tamamı herkese açık olacak."
        : isVideo
          ? "Video yeniden kodlanmadı; varsa video meta verileri korunur."
          : "Görsel WebP biçimine çevrildi, en fazla 2000 px olarak ölçeklendi; EXIF, kamera ve konum bilgileri tamamen temizlendi.";
      return { file: mediaFile, removed };
    },

    async deleteMedia(src) {
      state = { ...state, media: state.media.filter((m) => m.src !== src) };
      return structuredClone(state.media);
    },

    async saveDraft(draft: Draft) {
      const idx = state.drafts.findIndex((d) => d.id === draft.id);
      const next = idx >= 0 ? state.drafts.map((d, i) => (i === idx ? draft : d)) : [draft, ...state.drafts];
      state = { ...state, drafts: next };
      return structuredClone(state.drafts);
    },

    async deleteDraft(id) {
      state = { ...state, drafts: state.drafts.filter((d) => d.id !== id) };
      return structuredClone(state.drafts);
    },

    async publishDraft(id, version) {
      if (version !== state.version) {
        throw new ApiError("Dosyalar başka bir yerde değişmiş (409).", 409);
      }
      const draft = state.drafts.find((d) => d.id === id);
      if (!draft) throw new ApiError("Taslak bulunamadı.", 404);
      const nextContent = structuredClone(state.content);
      if (draft.list === "projects" && Array.isArray(nextContent.projects)) {
        const entry = isRecord(draft.entry) ? { ...draft.entry, visible: true } : draft.entry;
        nextContent.projects.push(entry);
      }
      versionNum += 1;
      state = {
        ...state,
        content: nextContent,
        drafts: state.drafts.filter((d) => d.id !== id),
        version: `mock-v${String(versionNum)}`,
        problems: computeProblems(nextContent),
        unsent: true,
      };
      return structuredClone(state);
    },

    async getChanges() {
      const changes: Change[] = [
        {
          place: "Profil › Ne arıyorum (Türkçe)",
          before: "(boş)",
          after: "Yazılım geliştirme ve gömülü sistemler alanında tam zamanlı fırsatlara açığım.",
        },
        {
          place: "Projeler › TanıKode › Kısa özet (Türkçe)",
          before: "Kod asistanı ve bitirme projesi.",
          after: "Kod asistanı ve bitirme projemiz.",
        },
      ];
      return { changes, files: ["src/content/data/site.json", "src/content/data/projects.json"] };
    },

    async send() {
      jobTick = 0;
      activeJob = {
        id: `job-${String(Date.now())}`,
        steps: [
          { name: "İçerik şeması doğrulanıyor", state: "running" },
          { name: "Site derleniyor (build)", state: "waiting" },
          { name: "Değişiklikler kaydediliyor (commit)", state: "waiting" },
          { name: "develop dalına gönderiliyor (push)", state: "waiting" },
        ],
        finished: false,
      };
      return structuredClone(activeJob);
    },

    async getJob() {
      if (!activeJob) return null;
      jobTick += 1;
      if (jobTick === 1) {
        activeJob = {
          ...activeJob,
          steps: [
            { name: "İçerik şeması doğrulanıyor", state: "done" },
            { name: "Site derleniyor (build)", state: "running" },
            { name: "Değişiklikler kaydediliyor (commit)", state: "waiting" },
            { name: "develop dalına gönderiliyor (push)", state: "waiting" },
          ],
        };
      } else if (jobTick === 2) {
        activeJob = {
          ...activeJob,
          steps: [
            { name: "İçerik şeması doğrulanıyor", state: "done" },
            { name: "Site derleniyor (build)", state: "done" },
            { name: "Değişiklikler kaydediliyor (commit)", state: "done" },
            { name: "develop dalına gönderiliyor (push)", state: "running" },
          ],
        };
      } else {
        const commit = "a7c91e2";
        activeJob = {
          ...activeJob,
          steps: [
            { name: "İçerik şeması doğrulanıyor", state: "done" },
            { name: "Site derleniyor (build)", state: "done" },
            { name: "Değişiklikler kaydediliyor (commit)", state: "done" },
            { name: "develop dalına gönderiliyor (push)", state: "done", detail: `Commit ${commit} gönderildi.` },
          ],
          finished: true,
          commit,
        };
        state = { ...state, unsent: false };
        history = [{ commit, date: "2027-01-01 19:58", summary: "Panelden gönderilen içerik güncellemesi" }, ...history];
      }
      return structuredClone(activeJob);
    },

    async getHistory() {
      return structuredClone(history);
    },

    async restore(commit) {
      versionNum += 1;
      state = {
        ...state,
        version: `mock-v${String(versionNum)}`,
        unsent: true,
      };
      history = [
        { commit: `r${commit.slice(0, 6)}`, date: "2027-01-01 19:59", summary: `${commit} sürümüne dönüldü` },
        ...history,
      ];
      return structuredClone(state);
    },
  };
}
