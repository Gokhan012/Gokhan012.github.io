import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { Content, Draft, Problem, State, Version } from "../api.ts";
import appStyles from "./App.module.css";
import { ApiError, type AdminClient, type UploadOptions } from "./client.ts";
import { FormContext } from "./components/context.ts";
import { DraftsView } from "./components/DraftsView.tsx";
import { HistoryView } from "./components/HistoryView.tsx";
import layoutStyles from "./components/Layout.module.css";
import { MediaManager } from "./components/MediaManager.tsx";
import { PreviewPane } from "./components/PreviewPane.tsx";
import { ProfileForm } from "./components/ProfileForm.tsx";
import { ProjectsForm } from "./components/ProjectsForm.tsx";
import { SchemaForm } from "./components/SchemaForm.tsx";
import { SectionsForm } from "./components/SectionsForm.tsx";
import { SendDialog } from "./components/SendDialog.tsx";
import {
  computeDirtyState,
  countMissingTranslations,
  getAtPath,
  isLocalizedValue,
  isRecord,
  MENU_ENTRIES,
  searchContentTexts,
  setAtPath,
  targetForProblem,
  type MenuId,
  type PathSegment,
} from "./logic/content.ts";
import { newId, restoreDeletedItem } from "./logic/list.ts";
import { mergeAfterConflict, type MergeConflict } from "./logic/merge.ts";
import { readablePath } from "./logic/labels.ts";
import { afterSaving, mergeDrafts, openDrafts } from "./logic/drafts.ts";
import { draftListPath, removeProject, restoreProject, withDraft } from "./logic/projects.ts";
import { emptyEntry, type JsonSchema } from "./logic/schema.ts";

export interface AppProps {
  client: AdminClient;
}

/** Where the preview stands while a form is open. */
const SECTION_OF: Partial<Record<MenuId, string>> = {
  profile: "hak",
  projects: "projeler",
  experience: "deneyim",
  skills: "yetenek",
};

interface PendingJump {
  fieldPath: string;
}

export function App({ client }: AppProps) {
  const [state, setState] = useState<State | null>(null);
  const [draftContent, setDraftContent] = useState<Content | null>(null);
  const [editedDrafts, setEditedDrafts] = useState<Record<string, Draft>>({});
  const [problems, setProblems] = useState<readonly Problem[]>([]);
  const [history, setHistory] = useState<readonly Version[]>([]);
  const [activeMenu, setActiveMenu] = useState<MenuId>("profile");
  const [selectedProject, setSelectedProject] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [conflictOffer, setConflictOffer] = useState(false);
  const [mergeConflicts, setMergeConflicts] = useState<readonly MergeConflict[]>([]);
  const [bannerOk, setBannerOk] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{ label: string; run: () => void } | null>(null);
  const [undoToast, setUndoToast] = useState<{ message: string; undo: () => void } | null>(null);
  /** What the preview shows: the last content without mistakes. */
  const [previewed, setPreviewed] = useState<Content | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftProblems, setDraftProblems] = useState<readonly Problem[]>([]);
  const [pendingJump, setPendingJump] = useState<PendingJump | null>(null);
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const loadedRef = useRef(false);
  /** The forms as they are now, for answers that arrive while someone goes on typing. */
  const formsRef = useRef({ draftContent, editedDrafts });
  useLayoutEffect(() => {
    formsRef.current = { draftContent, editedDrafts };
  }, [draftContent, editedDrafts]);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    Promise.all([client.getState(), client.getHistory()])
      .then(([initial, versions]) => {
        if (cancelled) return;
        setState(initial);
        setDraftContent(structuredClone(initial.content));
        setProblems(initial.problems);
        setPreviewed(initial.content);
        setHistory(versions);
        loadedRef.current = true;
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setBannerError(err instanceof Error ? err.message : "Panel verileri yüklenemedi.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [client]);

  const schemas = useMemo(
    () => (state ? (state.schema as Record<keyof Content, JsonSchema>) : undefined),
    [state],
  );

  const dirty = useMemo(() => {
    if (!state || !draftContent) {
      return { dirtyPaths: new Set<string>(), dirtyMenus: new Set<MenuId>(), hasChanges: false };
    }
    const base = computeDirtyState(state.content, draftContent);
    const hasDraftEdits = Object.keys(editedDrafts).length > 0;
    if (hasDraftEdits) base.dirtyMenus.add("drafts");
    return { ...base, hasChanges: base.hasChanges || hasDraftEdits };
  }, [state, draftContent, editedDrafts]);

  const hasContentEdits = useMemo(
    () => (state && draftContent ? computeDirtyState(state.content, draftContent).hasChanges : false),
    [state, draftContent],
  );

  const missing = useMemo(
    () =>
      draftContent
        ? countMissingTranslations(draftContent, schemas)
        : {
            total: 0,
            byMenu: Object.fromEntries(MENU_ENTRIES.map((m) => [m.id, 0])) as Record<MenuId, number>,
            missingByPath: new Map<string, "tr" | "en">(),
          },
    [draftContent, schemas],
  );

  const searchHits = useMemo(
    () => (draftContent ? searchContentTexts(draftContent, searchQuery, 30, schemas) : []),
    [draftContent, searchQuery, schemas],
  );

  // Warn before leaving when there are unsaved changes (content OR drafts)
  useEffect(() => {
    if (!dirty.hasChanges) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [dirty.hasChanges]);

  // The draft that is open, as it is in its form right now.
  const openDraft = useMemo(() => {
    if (activeMenu !== "drafts" || !state) return null;
    const all = openDrafts(state.drafts, editedDrafts);
    const saved = all.find((draft) => draft.id === draftId) ?? all[0];
    return saved ? (editedDrafts[saved.id] ?? saved) : null;
  }, [activeMenu, state, draftId, editedDrafts]);

  // The preview follows every change. While a draft is open it is shown inside the site, and its problems are its own.
  useEffect(() => {
    if (!draftContent || !loadedRef.current) return;
    const shown = openDraft ? withDraft(draftContent, openDraft.list, openDraft.entry) : draftContent;
    let stale = false;
    const timer = window.setTimeout(() => {
      client
        .putPreview(shown)
        .then((res) => {
          if (stale) return;
          const waits = res.problems.some((p) => p.kind === "error");
          if (!waits) setPreviewed(shown);
          setPreviewError(waits ? "Önizleme, aşağıda işaretli alanlar düzelince yenilenir." : null);
          if (!openDraft) {
            setProblems(res.problems);
            return;
          }
          const list = draftListPath(openDraft.list);
          const own = String(((getAtPath(shown, list) as unknown[] | undefined)?.length ?? 1) - 1);
          const isOwn = (p: Problem) => list.every((key, i) => p.path[i] === key) && String(p.path[list.length]) === own;
          setDraftProblems(
            res.problems.filter(isOwn).map((p) => ({ ...p, path: ["draft", ...p.path.slice(list.length + 1)] })),
          );
          setProblems(res.problems.filter((p) => !isOwn(p)));
        })
        .catch((err: unknown) => {
          if (!stale) setPreviewError(err instanceof Error ? err.message : "Önizleme güncellenemedi.");
        });
    }, 300);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [client, draftContent, openDraft]);

  // Scroll, focus, and highlight a jumped-to field after menu/project switch
  useEffect(() => {
    if (!pendingJump) return;
    const frame = window.requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-field-path="${pendingJump.fieldPath}"]`);
      if (target) {
        for (let up: HTMLElement | null = target; up; up = up.parentElement) {
          if (up instanceof HTMLDetailsElement) up.open = true;
        }
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        target.setAttribute("data-highlighted", "true");
        const focusable = target.querySelector<HTMLElement>("input, textarea, select, button");
        focusable?.focus({ preventScroll: true });
        window.setTimeout(() => {
          target.removeAttribute("data-highlighted");
        }, 2000);
      }
      setPendingJump(null);
    });
    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [pendingJump, activeMenu, selectedProject]);

  // Confirm modal sync
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (confirmState && !dialog.open) dialog.showModal();
    else if (!confirmState && dialog.open) dialog.close();
  }, [confirmState]);

  const jumpToTarget = useCallback((menu: MenuId, fieldPath: string, projectIndex?: number) => {
    setActiveMenu(menu);
    if (projectIndex !== undefined) setSelectedProject(projectIndex);
    setPendingJump({ fieldPath });
  }, []);

  const updateAt = useCallback((path: readonly PathSegment[], nextValue: unknown) => {
    setDraftContent((prev) => (prev ? setAtPath(prev, path, nextValue) : prev));
    setBannerOk(null);
  }, []);

  const askFirst = (label: string, run: () => void) => {
    setConfirmState({ label, run });
  };

  const handleSave = async () => {
    if (!state || !draftContent) return;
    setSaving(true);
    setUndoToast(null);
    setBannerError(null);
    setConflictOffer(false);
    setMergeConflicts([]);
    setBannerOk(null);

    const failures: string[] = [];
    let contentSaved = false;
    let latestVersion = state.version;
    let latestProblems = problems;
    let latestDrafts = state.drafts;
    const savedDrafts: Draft[] = [];
    const answers: Draft[] = [];

    try {
      if (hasContentEdits) {
        try {
          const res = await client.save(draftContent, state.version);
          contentSaved = true;
          latestVersion = res.version;
          latestProblems = res.problems;
        } catch (err) {
          if (err instanceof ApiError) {
            if (err.problems.length > 0) setProblems(err.problems);
            if (err.status === 409) setConflictOffer(true);
          }
          const msg = err instanceof Error ? err.message : "Bilinmeyen hata.";
          failures.push(`Site içeriği kaydedilemedi: ${msg}`);
        }
      }

      const dirtyDraftList = Object.values(editedDrafts);
      for (const draft of dirtyDraftList) {
        try {
          latestDrafts = await client.saveDraft(draft);
          savedDrafts.push(draft);
          answers.push(...latestDrafts.filter(({ id }) => id === draft.id));
        } catch (err) {
          if (err instanceof ApiError && err.status === 409) setConflictOffer(true);
          const nameObj = isRecord(draft.entry) ? draft.entry.name ?? draft.entry.title : null;
          const draftLabel =
            isLocalizedValue(nameObj) && (nameObj.tr || nameObj.en) ? nameObj.tr || nameObj.en : draft.id;
          const msg = err instanceof Error ? err.message : "Bilinmeyen hata.";
          failures.push(`Taslak kaydedilemedi (${draftLabel}): ${msg}`);
        }
      }

      if (contentSaved || savedDrafts.length > 0) {
        setState((prev) =>
          prev
            ? {
                ...prev,
                content: contentSaved ? structuredClone(draftContent) : prev.content,
                version: latestVersion,
                problems: latestProblems,
                unsent: contentSaved ? true : prev.unsent,
                drafts: latestDrafts,
              }
            : prev,
        );
        if (contentSaved) setProblems(latestProblems);
        setEditedDrafts((prev) => afterSaving(prev, savedDrafts, answers));
      }

      if (failures.length > 0) {
        setBannerError(failures.join(" "));
        if (contentSaved && savedDrafts.length === 0) {
          setBannerOk("Site içeriği kaydedildi ancak bazı taslaklar kaydedilemedi.");
        } else if (!contentSaved && savedDrafts.length > 0) {
          setBannerOk(`${String(savedDrafts.length)} taslak kaydedildi ancak site içeriği kaydedilemedi.`);
        }
      } else if (contentSaved && savedDrafts.length > 0) {
        setBannerOk("Site değişiklikleri ve taslaklar kaydedildi.");
      } else if (savedDrafts.length > 0) {
        setBannerOk("Taslaklar kaydedildi.");
      } else if (contentSaved) {
        setBannerOk("Değişikliklerin kaydedildi.");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleMergeRemote = async () => {
    if (!state || !draftContent) return;
    try {
      const fresh = await client.getState();
      const now = formsRef.current;
      const { merged, conflicts } = mergeAfterConflict(state.content, now.draftContent ?? draftContent, fresh.content);
      const drafts = mergeDrafts(state.drafts, now.editedDrafts, fresh.drafts);
      setState(fresh);
      setDraftContent(merged);
      setEditedDrafts(drafts.edited);
      setConflictOffer(false);
      setMergeConflicts(conflicts);
      setBannerError(null);
      setBannerOk(
        conflicts.length > 0
          ? "Güncel sürüm alındı ve yazdıkların korundu. İki tarafta da değişen alanları aşağıda kontrol et."
          : drafts.conflicts > 0
            ? "Güncel sürüm alındı. Taslakta iki pencerede de değişen alanlarda bu pencerede yazdığın kaldı; kontrol edip kaydet."
          : "Güncel sürüm alındı ve yazdıkların korundu. Şimdi yeniden kaydedebilirsin.",
      );
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Güncel sürüm alınamadı.");
    }
  };

  const handleRevert = () => {
    if (!state) return;
    setConfirmState({
      label: "Kaydedilmemiş tüm değişikliklerin geri alınsın mı?",
      run: () => {
        setDraftContent(structuredClone(state.content));
        setEditedDrafts({});
        setProblems(state.problems);
        setBannerError(null);
        setConflictOffer(false);
        setMergeConflicts([]);
        setBannerOk("Kaydedilmemiş değişiklikler geri alındı.");
      },
    });
  };

  const handleUpload = async (file: File, options: UploadOptions) => {
    const res = await client.upload(file, options);
    const fresh = await client.getState();
    setState((prev) => (prev ? { ...prev, media: fresh.media } : fresh));
    return res;
  };

  const handleDeleteMedia = async (src: string) => {
    try {
      const media = await client.deleteMedia(src);
      setState((prev) => (prev ? { ...prev, media } : prev));
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Dosya silinemedi.");
    }
  };

  const handleEditDraft = (draft: Draft) => {
    setEditedDrafts((prev) => ({ ...prev, [draft.id]: draft }));
  };

  const handleRevertDraft = (id: string) => {
    setEditedDrafts((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => k !== id)));
  };

  const handleSaveDraft = async (draft: Draft) => {
    setBannerError(null);
    try {
      const drafts = await client.saveDraft(draft);
      setState((prev) => (prev ? { ...prev, drafts } : prev));
      setEditedDrafts((prev) => afterSaving(prev, [draft], drafts));
      setBannerOk("Taslak kaydedildi.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setConflictOffer(true);
      setBannerError(err instanceof Error ? err.message : "Taslak kaydedilemedi; yazdıkların kaybolmadı.");
    }
  };

  const handleDeleteDraft = async ({ id, changed }: Draft) => {
    try {
      const drafts = await client.deleteDraft(id, changed);
      setState((prev) => (prev ? { ...prev, drafts } : prev));
      handleRevertDraft(id);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setConflictOffer(true);
      setBannerError(err instanceof Error ? err.message : "Taslak silinemedi.");
    }
  };

  /** Shows what the server put into the files. What was typed since `before` stays, on top of it. */
  const takeOver = (next: State, before: Content) => {
    setState(next);
    const { merged, conflicts } = mergeAfterConflict(before, formsRef.current.draftContent ?? before, next.content);
    setDraftContent(merged);
    setMergeConflicts(conflicts);
    setProblems(next.problems);
  };

  const handlePublishDraft = async ({ id, changed }: Draft) => {
    if (!state || hasContentEdits) return;
    try {
      const next = await client.publishDraft(id, changed, state.version);
      takeOver(next, state.content);
      handleRevertDraft(id);
      setBannerOk("Taslak site verilerine eklendi.");
      const list = state.drafts.find((draft) => draft.id === id)?.list;
      setActiveMenu(list === "experience" || list === "skills" ? list : list === "certificates" ? "profile" : "projects");
      if (list === "projects") setSelectedProject((next.content.projects as unknown[]).length - 1);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) setConflictOffer(true);
      setBannerError(err instanceof Error ? err.message : "Taslak siteye eklenemedi.");
    }
  };

  const handleRestore = async (commit: string) => {
    if (!state || dirty.hasChanges) return;
    try {
      const next = await client.restore(commit, state.version);
      takeOver(next, state.content);
      setHistory(await client.getHistory());
      setBannerOk("Önceki sürüm geri yüklendi.");
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Sürüme dönülemedi.");
    }
  };

  const handleStartDraftProject = () => {
    const projectItemSchema = schemas?.projects.items ?? {};
    const entry = emptyEntry(projectItemSchema, "taslak");
    const id = isRecord(entry) && typeof entry.id === "string" && entry.id ? entry.id : newId("taslak");
    if (isRecord(entry)) {
      entry.id = id;
      entry.visible = false;
    }
    setDraftId(id);
    void handleSaveDraft({
      id,
      list: "projects",
      entry,
      changed: "",
    }).then(() => {
      setActiveMenu("drafts");
    });
  };

  const handleUndoDelete = () => {
    if (!undoToast) return;
    undoToast.undo();
    setUndoToast(null);
  };

  const offerUndo = (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => {
    setUndoToast({
      message,
      undo: () => {
        setDraftContent((now) => {
          const list = now && getAtPath(now, listPath);
          return Array.isArray(list) ? setAtPath(now, listPath, restoreDeletedItem(list, index, removedItem)) : now;
        });
      },
    });
  };

  const handleRemoveProject = (index: number, title: string) => {
    if (!draftContent) return;
    const before = draftContent;
    const after = removeProject(before, index);
    setDraftContent(after);
    setSelectedProject(Math.max(0, index - 1));
    setUndoToast({ message: `"${title}" silindi.`, undo: () => {
        setDraftContent((now) => now && restoreProject(before, after, now, index));
      },
    });
  };

  const unusedMedia = useMemo(() => (state ? state.media.filter((m) => !m.draft && m.usedBy.length === 0) : []), [state]);

  if (!state || !draftContent || !schemas) {
    return (
      <main className={appStyles.main}>
        <h1>Yönetim Paneli</h1>
        {bannerError ? (
          <p className={layoutStyles.errorBox} role="alert">
            {bannerError}
          </p>
        ) : (
          <p>Yükleniyor...</p>
        )}
      </main>
    );
  }

  const schemaOf = (name: keyof Content): JsonSchema => schemas[name] ?? {};
  const siteObj = isRecord(draftContent.site) ? draftContent.site : {};
  const projectsList = Array.isArray(draftContent.projects) ? draftContent.projects : [];
  const hardErrors = problems.filter((p) => p.kind === "error");

  const tools = {
    media: state.media,
    mediaBase: state.preview,
    projects: projectsList.flatMap((raw) =>
      isRecord(raw) && typeof raw.id === "string"
        ? [{ id: raw.id, name: isLocalizedValue(raw.name) ? raw.name.tr || raw.name.en || raw.id : raw.id }]
        : [],
    ),
    upload: handleUpload,
    confirm: askFirst,
  };

  return (
    <FormContext.Provider value={tools}>
    <div className={appStyles.shell}>
      <header className={appStyles.topbar}>
        <div className={appStyles.brand}>
          <h1>Yönetim Paneli</h1>
          {dirty.hasChanges ? (
            <span className={layoutStyles.badgeDirty}>Değişti</span>
          ) : state.unsent ? (
            <span className={layoutStyles.badgeMissing}>Gönderilmedi</span>
          ) : null}
        </div>

        <div className={appStyles.searchWrap}>
          <label htmlFor="admin-search" className={appStyles.srOnly}>
            Tüm metinlerde ara
          </label>
          <input
            id="admin-search"
            type="search"
            placeholder="Tüm metinlerde ara..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
            }}
          />
          {searchHits.length > 0 && (
            <ul className={appStyles.searchResults} role="listbox" aria-label="Arama sonuçları">
              {searchHits.map((hit, i) => (
                <li key={`${hit.label}-${String(i)}`}>
                  <button
                    type="button"
                    className={appStyles.searchHit}
                    onClick={() => {
                      jumpToTarget(hit.menu, hit.fieldPath, hit.projectIndex);
                      setSearchQuery("");
                    }}
                  >
                    <strong>{hit.label}</strong>
                    <span className={layoutStyles.badgeMuted}>{hit.snippet}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={appStyles.topActions}>
          {dirty.hasChanges && (
            <button type="button" onClick={handleRevert}>
              Değişiklikleri geri al
            </button>
          )}
          <button
            type="button"
            className={layoutStyles.primaryBtn}
            disabled={!dirty.hasChanges || saving}
            onClick={() => void handleSave()}
          >
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>
          <button
            type="button"
            onClick={() => {
              setSendOpen(true);
            }}
          >
            Gönder
          </button>
          <button type="button" disabled title={state.cannotPublishBecause} aria-describedby="publish-reason">
            Yayına al
          </button>
          <span id="publish-reason" className={appStyles.srOnly}>
            {state.cannotPublishBecause}
          </span>
        </div>
      </header>

      <div className={appStyles.workspace}>
        <nav className={appStyles.sidebar} aria-label="Bölüm menüsü">
          <ul className={appStyles.navList}>
            {MENU_ENTRIES.map((entry) => {
              const isDirty = dirty.dirtyMenus.has(entry.id);
              const missingCount = missing.byMenu[entry.id];
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className={appStyles.navBtn}
                    aria-current={activeMenu === entry.id ? "page" : undefined}
                    onClick={() => {
                      setActiveMenu(entry.id);
                    }}
                  >
                    <span>{entry.label}</span>
                    <span className={appStyles.navMeta}>
                      {isDirty && <span className={appStyles.dirtyDot} aria-label="Kaydedilmemiş değişiklik" />}
                      {missingCount > 0 && <span className={layoutStyles.badgeMissing}>{missingCount} eksik</span>}
                      {entry.id === "drafts" && state.drafts.length > 0 && <span>({state.drafts.length})</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <main className={appStyles.main}>
          {bannerError && (
            <div className={layoutStyles.errorBox} role="alert">
              <p>{bannerError}</p>
              {conflictOffer && (
                <div className={layoutStyles.rowActions} style={{ marginTop: 10 }}>
                  <button type="button" className={layoutStyles.primaryBtn} onClick={() => void handleMergeRemote()}>
                    Güncel halini al, yazdıklarımı koru
                  </button>
                </div>
              )}
            </div>
          )}

          {mergeConflicts.length > 0 && (
            <div className={layoutStyles.warningBox} role="alert">
              <strong>İki tarafta da değişen alanlar ({mergeConflicts.length}):</strong>
              <ul className={appStyles.problemList}>
                {mergeConflicts.map((c) => (
                  <li key={c.label}>
                    {c.label}: senin yazdığın korundu (diğer sürüm: {String(c.remoteValue)})
                  </li>
                ))}
              </ul>
            </div>
          )}

          {hardErrors.length > 0 && (
            <div className={layoutStyles.errorBox} role="alert">
              <strong>Düzeltilmesi gereken alanlar ({hardErrors.length}):</strong>
              <ul className={appStyles.problemList}>
                {hardErrors.map((p, idx) => {
                  const target = targetForProblem(p);
                  return (
                    <li key={`${target.fieldPath}-${String(idx)}`}>
                      <button
                        type="button"
                        className={appStyles.problemJump}
                        onClick={() => {
                          jumpToTarget(target.menu, target.fieldPath, target.projectIndex);
                        }}
                      >
                        <span>
                          {readablePath(p.path, { properties: schemas })}: {target.message}
                        </span>
                        <span>Alana git →</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {bannerOk && (
            <div className={layoutStyles.okBox} role="status">
              {bannerOk}
            </div>
          )}

          {activeMenu === "profile" && (
            <ProfileForm
              site={siteObj}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "projects" && (
            <ProjectsForm
              projects={projectsList}
              projectSchema={schemaOf("projects").items ?? {}}
              selectedIndex={selectedProject}
              onSelectIndex={setSelectedProject}
              onChange={updateAt}
              onRemove={handleRemoveProject}
              onStartDraftProject={handleStartDraftProject}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "experience" && (
            <SchemaForm
              rootPath={["experience"]}
              schema={schemaOf("experience")}
              value={draftContent.experience}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "skills" && (
            <SchemaForm
              rootPath={["skills"]}
              schema={schemaOf("skills")}
              value={draftContent.skills}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "sections" && (
            <SectionsForm site={siteObj} projects={projectsList} onChange={updateAt} />
          )}

          {activeMenu === "phone" && (
            <SchemaForm
              rootPath={["phone"]}
              schema={schemaOf("phone")}
              value={draftContent.phone}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "laptop" && (
            <div className={layoutStyles.sectionStack}>
              <SchemaForm
                rootPath={["laptop"]}
                schema={schemaOf("laptop")}
                value={draftContent.laptop}
                onChange={updateAt}
                dirtyPaths={dirty.dirtyPaths}
                problems={problems}
                onRequestDelete={askFirst}
                onUndoableDelete={offerUndo}
              />
              <SchemaForm
                rootPath={["questions"]}
                schema={schemaOf("questions")}
                value={draftContent.questions}
                onChange={updateAt}
                dirtyPaths={dirty.dirtyPaths}
                problems={problems}
                onRequestDelete={askFirst}
                onUndoableDelete={offerUndo}
              />
            </div>
          )}

          {activeMenu === "labels" && (
            <SchemaForm
              rootPath={["labels"]}
              schema={schemaOf("labels")}
              value={draftContent.labels}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "texts" && (
            <SchemaForm
              rootPath={["texts"]}
              schema={schemaOf("texts")}
              value={draftContent.texts}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={askFirst}
              onUndoableDelete={offerUndo}
            />
          )}

          {activeMenu === "media" && (
            <MediaManager
              media={state.media}
              onUpload={handleUpload}
              onDelete={handleDeleteMedia}
              onRequestDelete={askFirst}
            />
          )}

          {activeMenu === "drafts" && (
            <DraftsView
              drafts={openDrafts(state.drafts, editedDrafts)}
              editedDrafts={editedDrafts}
              current={openDraft}
              onOpen={setDraftId}
              problems={draftProblems}
              schemas={schemas}
              hasUnsavedContent={hasContentEdits}
              onEditDraft={handleEditDraft}
              onSaveDraft={handleSaveDraft}
              onRevertDraft={handleRevertDraft}
              onDeleteDraft={handleDeleteDraft}
              onPublishDraft={handlePublishDraft}
              onRequestDelete={askFirst}
              onUndoableDelete={(message, draft, path, index, removed) => {
                setUndoToast({
                  message,
                  undo: () => {
                    setEditedDrafts((edits) => {
                      const now = edits[draft.id] ?? draft;
                      const list = getAtPath(now.entry, path);
                      if (!Array.isArray(list)) return edits;
                      const entry = setAtPath(now.entry, path, restoreDeletedItem(list, index, removed));
                      return { ...edits, [draft.id]: { ...now, entry } };
                    });
                  },
                });
              }}
            />
          )}

          {activeMenu === "history" && (
            <HistoryView
              versions={history}
              hasUnsavedChanges={dirty.hasChanges}
              onRestore={handleRestore}
              onRequestConfirm={askFirst}
            />
          )}
        </main>

        <PreviewPane
          className={appStyles.preview}
          previewBase={state.preview}
          project={
            openDraft
              ? openDraft.list === "projects" && openDraft.entry
              : activeMenu === "projects" && projectsList[selectedProject]
          }
          isDraft={openDraft !== null}
          section={SECTION_OF[openDraft ? (openDraft.list === "certificates" ? "profile" : openDraft.list) : activeMenu]}
          content={draftContent}
          previewed={previewed}
          previewError={previewError}
        />
      </div>

      <SendDialog
        open={sendOpen}
        onClose={() => {
          setSendOpen(false);
        }}
        onFinished={() => {
          void client.getHistory().then(setHistory);
          void client.getState().then((now) => {
            setState((prev) => prev && { ...prev, unsent: now.unsent });
          });
        }}
        loadChanges={() => client.getChanges()}
        startSend={() => client.send(state.version)}
        pollJob={() => client.getJob()}
        unusedMedia={unusedMedia}
        missingTranslations={missing.total}
        hasUnsavedChanges={dirty.hasChanges}
      />

      <dialog
        ref={confirmDialogRef}
        className={layoutStyles.dialog}
        aria-labelledby="confirm-title"
        onClose={() => {
          setConfirmState(null);
        }}
      >
        {confirmState && (
          <>
            <h2 id="confirm-title" className={layoutStyles.groupTitle}>
              Onay gerekiyor
            </h2>
            <p style={{ marginTop: 12 }}>{confirmState.label}</p>
            <div className={layoutStyles.dialogActions}>
              <button
                type="button"
                onClick={() => {
                  setConfirmState(null);
                }}
              >
                Vazgeç
              </button>
              <button
                type="button"
                className={layoutStyles.primaryBtn}
                onClick={() => {
                  const fn = confirmState.run;
                  setConfirmState(null);
                  fn();
                }}
              >
                Onayla
              </button>
            </div>
          </>
        )}
      </dialog>

      {undoToast && (
        <div className={appStyles.toast} role="status" aria-live="polite">
          <span>{undoToast.message}</span>
          <button type="button" onClick={handleUndoDelete}>
            Geri al
          </button>
          <button
            type="button"
            onClick={() => {
              setUndoToast(null);
            }}
          >
            Kapat
          </button>
        </div>
      )}
    </div>
    </FormContext.Provider>
  );
}
