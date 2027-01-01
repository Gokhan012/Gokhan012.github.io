import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { Content, Draft, Problem, State, Version } from "../api.ts";
import appStyles from "./App.module.css";
import { ApiError, type AdminClient, type UploadOptions } from "./client.ts";
import { DraftsView } from "./components/DraftsView.tsx";
import { HistoryView } from "./components/HistoryView.tsx";
import layoutStyles from "./components/Layout.module.css";
import { MediaManager } from "./components/MediaManager.tsx";
import { PreviewPane } from "./components/PreviewPane.tsx";
import { ProfileForm } from "./components/ProfileForm.tsx";
import { ProjectsForm } from "./components/ProjectsForm.tsx";
import { SchemaForm } from "./components/SchemaForm.tsx";
import { SendDialog } from "./components/SendDialog.tsx";
import {
  computeDirtyState,
  countMissingTranslations,
  isRecord,
  MENU_ENTRIES,
  searchContentTexts,
  setAtPath,
  type MenuId,
  type PathSegment,
} from "./logic/content.ts";
import type { JsonSchema } from "./logic/schema.ts";

export interface AppProps {
  client: AdminClient;
}

export function App({ client }: AppProps) {
  const [state, setState] = useState<State | null>(null);
  const [draftContent, setDraftContent] = useState<Content | null>(null);
  const [problems, setProblems] = useState<readonly Problem[]>([]);
  const [history, setHistory] = useState<readonly Version[]>([]);
  const [activeMenu, setActiveMenu] = useState<MenuId>("profile");
  const [selectedProject, setSelectedProject] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerOk, setBannerOk] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<{ label: string; run: () => void } | null>(null);
  const [undoToast, setUndoToast] = useState<{ message: string; undo: () => void } | null>(null);
  const confirmDialogRef = useRef<HTMLDialogElement>(null);

  // Initial load
  useEffect(() => {
    let cancelled = false;
    Promise.all([client.getState(), client.getHistory()])
      .then(([initial, versions]) => {
        if (cancelled) return;
        setState(initial);
        setDraftContent(structuredClone(initial.content));
        setProblems(initial.problems);
        setHistory(versions);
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

  const dirty = useMemo(
    () =>
      state && draftContent
        ? computeDirtyState(state.content, draftContent)
        : { dirtyPaths: new Set<string>(), dirtyMenus: new Set<MenuId>(), hasChanges: false },
    [state, draftContent],
  );

  const missing = useMemo(
    () =>
      draftContent
        ? countMissingTranslations(draftContent)
        : {
            total: 0,
            byMenu: Object.fromEntries(MENU_ENTRIES.map((m) => [m.id, 0])) as Record<MenuId, number>,
            missingByPath: new Map<string, "tr" | "en">(),
          },
    [draftContent],
  );

  const searchHits = useMemo(
    () => (draftContent ? searchContentTexts(draftContent, searchQuery) : []),
    [draftContent, searchQuery],
  );

  // Warn before leaving when there are unsaved changes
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

  // Debounced live preview sync
  useEffect(() => {
    if (!draftContent || !dirty.hasChanges) return;
    const timer = window.setTimeout(() => {
      client
        .putPreview(draftContent)
        .then((res) => {
          setProblems(res.problems);
        })
        .catch(() => {
          // Preview errors should not wipe user edits.
        });
    }, 350);
    return () => {
      window.clearTimeout(timer);
    };
  }, [client, draftContent, dirty.hasChanges]);

  // Confirm modal sync
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;
    if (confirmState && !dialog.open) dialog.showModal();
    else if (!confirmState && dialog.open) dialog.close();
  }, [confirmState]);

  const updateAt = useCallback((path: readonly PathSegment[], nextValue: unknown) => {
    setDraftContent((prev) => (prev ? setAtPath(prev, path, nextValue) : prev));
    setBannerOk(null);
  }, []);

  const handleSave = async () => {
    if (!state || !draftContent) return;
    setSaving(true);
    setBannerError(null);
    setBannerOk(null);
    try {
      const res = await client.save(draftContent, state.version);
      setState((prev) =>
        prev
          ? {
              ...prev,
              content: structuredClone(draftContent),
              version: res.version,
              problems: res.problems,
              unsent: true,
            }
          : prev,
      );
      setProblems(res.problems);
      setBannerOk("Değişiklikler kaydedildi.");
    } catch (err) {
      if (err instanceof ApiError && err.problems.length > 0) setProblems(err.problems);
      setBannerError(err instanceof Error ? err.message : "Kaydetme sırasında hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevert = () => {
    if (!state) return;
    setConfirmState({
      label: "Kaydedilmemiş tüm değişiklikler geri alınsın mı?",
      run: () => {
        setDraftContent(structuredClone(state.content));
        setProblems(state.problems);
        setBannerError(null);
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

  const handleSaveDraft = async (draft: Draft) => {
    try {
      const drafts = await client.saveDraft(draft);
      setState((prev) => (prev ? { ...prev, drafts } : prev));
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Taslak kaydedilemedi.");
    }
  };

  const handleDeleteDraft = async (id: string) => {
    try {
      const drafts = await client.deleteDraft(id);
      setState((prev) => (prev ? { ...prev, drafts } : prev));
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Taslak silinemedi.");
    }
  };

  const handlePublishDraft = async (id: string) => {
    if (!state) return;
    try {
      const next = await client.publishDraft(id, state.version);
      setState(next);
      setDraftContent(structuredClone(next.content));
      setProblems(next.problems);
      setBannerOk("Taslak site verilerine eklendi.");
      setActiveMenu("projects");
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Taslak siteye eklenemedi.");
    }
  };

  const handleRestore = async (commit: string) => {
    if (!state) return;
    try {
      const next = await client.restore(commit, state.version);
      setState(next);
      setDraftContent(structuredClone(next.content));
      setProblems(next.problems);
      setHistory(await client.getHistory());
      setBannerOk(`${commit} sürümü geri yüklendi.`);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : "Sürüme dönülemedi.");
    }
  };

  const handleStartDraftProject = () => {
    const id = `taslak-proje-${String(Date.now()).slice(-4)}`;
    void handleSaveDraft({
      id,
      list: "projects",
      entry: { id, visible: false, name: { tr: "Yeni Proje Taslağı", en: "" }, summary: { tr: "", en: "" } },
      changed: new Date().toISOString().slice(0, 16).replace("T", " "),
    }).then(() => {
      setActiveMenu("drafts");
    });
  };

  const unusedMedia = useMemo(() => (state ? state.media.filter((m) => m.usedBy.length === 0) : []), [state]);

  if (!state || !draftContent) {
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

  const schemaOf = (name: keyof Content): JsonSchema => (state.schema[name] as JsonSchema | undefined) ?? {};
  const siteObj = isRecord(draftContent.site) ? draftContent.site : {};
  const siteSchemaProps = schemaOf("site").properties ?? {};

  return (
    <div className={appStyles.shell}>
      <header className={appStyles.topbar}>
        <div className={appStyles.brand}>
          <h1>Yönetim Paneli</h1>
          {dirty.hasChanges && <span className={layoutStyles.badgeDirty}>Kaydedilmemiş değişiklik var</span>}
          {!dirty.hasChanges && state.unsent && (
            <span className={layoutStyles.badgeMissing}>Gönderilmemiş kayıt var</span>
          )}
        </div>

        <div className={appStyles.searchWrap}>
          <label htmlFor="admin-search" className={layoutStyles.badgeMuted} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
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
                      setActiveMenu(hit.menu);
                      if (hit.menu === "projects" && typeof hit.path[1] === "number") {
                        setSelectedProject(hit.path[1]);
                      }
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
          <div className={appStyles.publishWrap}>
            <button type="button" disabled title={state.cannotPublishBecause} aria-describedby="publish-reason">
              Yayına al
            </button>
            <span id="publish-reason" className={layoutStyles.badgeMuted} style={{ maxWidth: 220, fontSize: 13 }}>
              {state.cannotPublishBecause}
            </span>
          </div>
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
                      {entry.id === "drafts" && state.drafts.length > 0 && (
                        <span>({state.drafts.length})</span>
                      )}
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
              {bannerError}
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
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
              onOpenMedia={() => {
                setActiveMenu("media");
              }}
            />
          )}

          {activeMenu === "projects" && (
            <ProjectsForm
              projects={Array.isArray(draftContent.projects) ? draftContent.projects : []}
              selectedIndex={selectedProject}
              onSelectIndex={setSelectedProject}
              onChange={updateAt}
              onStartDraftProject={handleStartDraftProject}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
              onOpenMedia={() => {
                setActiveMenu("media");
              }}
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
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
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
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
            />
          )}

          {activeMenu === "sections" && (
            <div className={layoutStyles.sectionStack}>
              <SchemaForm
                rootPath={["site", "sections"]}
                schema={siteSchemaProps.sections ?? { type: "array", title: "Ana sayfa bölümleri" }}
                value={siteObj.sections}
                onChange={updateAt}
                dirtyPaths={dirty.dirtyPaths}
                problems={problems}
                onRequestDelete={(label, run) => {
                  setConfirmState({ label, run });
                }}
                onUndoableDelete={(message, undo) => {
                  setUndoToast({ message, undo });
                }}
              />
              <SchemaForm
                rootPath={["site", "quickOrder"]}
                schema={siteSchemaProps.quickOrder ?? { type: "array", title: "Hızlı bakış sırası" }}
                value={siteObj.quickOrder}
                onChange={updateAt}
                dirtyPaths={dirty.dirtyPaths}
                problems={problems}
                onRequestDelete={(label, run) => {
                  setConfirmState({ label, run });
                }}
                onUndoableDelete={(message, undo) => {
                  setUndoToast({ message, undo });
                }}
              />
            </div>
          )}

          {activeMenu === "phone" && (
            <SchemaForm
              rootPath={["phone"]}
              schema={schemaOf("phone")}
              value={draftContent.phone}
              onChange={updateAt}
              dirtyPaths={dirty.dirtyPaths}
              problems={problems}
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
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
                onRequestDelete={(label, run) => {
                  setConfirmState({ label, run });
                }}
                onUndoableDelete={(message, undo) => {
                  setUndoToast({ message, undo });
                }}
              />
              <SchemaForm
                rootPath={["questions"]}
                schema={schemaOf("questions")}
                value={draftContent.questions}
                onChange={updateAt}
                dirtyPaths={dirty.dirtyPaths}
                problems={problems}
                onRequestDelete={(label, run) => {
                  setConfirmState({ label, run });
                }}
                onUndoableDelete={(message, undo) => {
                  setUndoToast({ message, undo });
                }}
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
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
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
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
              onUndoableDelete={(message, undo) => {
                setUndoToast({ message, undo });
              }}
            />
          )}

          {activeMenu === "media" && (
            <MediaManager
              media={state.media}
              onUpload={handleUpload}
              onDelete={handleDeleteMedia}
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
            />
          )}

          {activeMenu === "drafts" && (
            <DraftsView
              drafts={state.drafts}
              onSaveDraft={handleSaveDraft}
              onDeleteDraft={handleDeleteDraft}
              onPublishDraft={handlePublishDraft}
              onRequestDelete={(label, run) => {
                setConfirmState({ label, run });
              }}
            />
          )}

          {activeMenu === "history" && (
            <HistoryView
              versions={history}
              onRestore={handleRestore}
              onRequestConfirm={(label, run) => {
                setConfirmState({ label, run });
              }}
            />
          )}
        </main>

        <PreviewPane
          className={appStyles.preview}
          previewBase={state.preview}
          activeMenu={activeMenu}
          selectedProjectIndex={selectedProject}
          content={draftContent}
        />
      </div>

      <SendDialog
        open={sendOpen}
        onClose={() => {
          setSendOpen(false);
          void client.getHistory().then(setHistory);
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
          <button
            type="button"
            onClick={() => {
              const fn = undoToast.undo;
              setUndoToast(null);
              fn();
            }}
          >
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
  );
}
