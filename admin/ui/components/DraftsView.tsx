import type { Content, Draft, MediaFile, Problem } from "../../api.ts";
import type { UploadOptions } from "../client.ts";
import { isLocalizedValue, isRecord, setAtPath, type PathSegment } from "../logic/content.ts";
import { newId } from "../logic/list.ts";
import { emptyEntry, slugifyTurkish, type JsonSchema } from "../logic/schema.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { MediaField } from "./MediaField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";
import { SchemaForm } from "./SchemaForm.tsx";

export interface DraftsViewProps {
  drafts: readonly Draft[];
  editedDrafts: Record<string, Draft>;
  schemas: Record<keyof Content, JsonSchema>;
  media: readonly MediaFile[];
  hasUnsavedContent: boolean;
  onEditDraft: (draft: Draft) => void;
  onSaveDraft: (draft: Draft) => Promise<void>;
  onRevertDraft: (id: string) => void;
  onCreateDraft: (draft: Draft) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onPublishDraft: (id: string) => Promise<void>;
  onUpload: (file: File, options: UploadOptions) => Promise<{ file: MediaFile; removed: string }>;
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, undo: () => void) => void;
}

const LIST_LABELS: Record<Draft["list"], string> = {
  projects: "Proje taslağı",
  certificates: "Sertifika taslağı",
  experience: "Deneyim taslağı",
  skills: "Yetenek taslağı",
};

function itemSchemaForDraft(list: Draft["list"], schemas: Record<keyof Content, JsonSchema>): JsonSchema {
  if (list === "projects") return schemas.projects.items ?? { type: "object", title: "Proje" };
  if (list === "experience") return schemas.experience.items ?? { type: "object", title: "Deneyim" };
  if (list === "skills") return schemas.skills.items ?? { type: "object", title: "Yetenek" };
  return schemas.site.properties?.profile?.properties?.certificates?.items ?? { type: "object", title: "Sertifika" };
}

function draftTitle(draft: Draft): string {
  if (isRecord(draft.entry)) {
    for (const k of ["name", "title"]) {
      const v = draft.entry[k];
      if (isLocalizedValue(v) && (v.tr || v.en)) return v.tr || v.en;
    }
  }
  return LIST_LABELS[draft.list];
}

/** Local-only drafts stored outside git. Edited locally with an explicit "Taslağı kaydet" button and full entry forms. */
export function DraftsView({
  drafts,
  editedDrafts,
  schemas,
  media,
  hasUnsavedContent,
  onEditDraft,
  onSaveDraft,
  onRevertDraft,
  onCreateDraft,
  onDeleteDraft,
  onPublishDraft,
  onUpload,
  onRequestDelete,
  onUndoableDelete,
}: DraftsViewProps) {
  const createDraft = (list: Draft["list"]) => {
    const itemSchema = itemSchemaForDraft(list, schemas);
    const entry = emptyEntry(itemSchema, "taslak");
    const id = isRecord(entry) && typeof entry.id === "string" && entry.id ? entry.id : newId("taslak");
    if (isRecord(entry)) {
      entry.id = id;
      if ("visible" in entry) entry.visible = false;
    }
    const draft: Draft = {
      id,
      list,
      entry,
      changed: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
    void onCreateDraft(draft);
  };

  return (
    <div className={styles.sectionStack}>
      <PublicRepoWarning />

      <div className={styles.fieldHeader}>
        <h2 className={styles.groupTitle}>Yerel taslaklar ({drafts.length})</h2>
        <div className={styles.rowActions}>
          <button type="button" className={styles.primaryBtn} onClick={() => createDraft("projects")}>
            + Proje taslağı
          </button>
          <button type="button" onClick={() => createDraft("experience")}>
            + Deneyim taslağı
          </button>
          <button type="button" onClick={() => createDraft("skills")}>
            + Yetenek taslağı
          </button>
          <button type="button" onClick={() => createDraft("certificates")}>
            + Sertifika taslağı
          </button>
        </div>
      </div>

      {hasUnsavedContent && (
        <p className={styles.warningBox}>
          Kaydedilmemiş site değişikliklerin var. Bir taslağı &ldquo;Siteye ekle&rdquo; ile taşımadan önce üstten
          kaydet.
        </p>
      )}

      {drafts.length === 0 ? (
        <p className={styles.badgeMuted}>Henüz taslak yok. Hazır olmayan kayıtları burada güvenle tutabilirsin.</p>
      ) : (
        <div className={styles.list}>
          {drafts.map((savedDraft) => {
            const current = editedDrafts[savedDraft.id] ?? savedDraft;
            const isDirty = savedDraft.id in editedDrafts;
            const title = draftTitle(current);
            const itemSchema = itemSchemaForDraft(current.list, schemas);
            const publishDisabled = hasUnsavedContent || isDirty;
            const publishReason = isDirty
              ? "Önce taslağı kaydet."
              : hasUnsavedContent
                ? "Önce kaydedilmemiş değişiklikleri kaydet."
                : undefined;

            const updateEntry = (relPath: readonly PathSegment[], nextVal: unknown) => {
              const subPath = relPath.slice(1);
              const nextEntry = setAtPath(current.entry, subPath, nextVal);
              onEditDraft({
                ...current,
                entry: nextEntry,
                changed: new Date().toISOString().slice(0, 16).replace("T", " "),
              });
            };

            const entryObj = isRecord(current.entry) ? current.entry : {};

            return (
              <div key={savedDraft.id} className={styles.listItem}>
                <div className={styles.listItemBar}>
                  <div>
                    <span className={styles.listItemTitle}>{title}</span>
                    <p className={styles.badgeMuted}>
                      {LIST_LABELS[current.list]} · Son değişiklik: {current.changed}
                      {isDirty ? " · Kaydedilmedi" : ""}
                    </p>
                  </div>
                  <div className={styles.rowActions}>
                    {isDirty && (
                      <button
                        type="button"
                        className={styles.smallBtn}
                        onClick={() => {
                          onRevertDraft(savedDraft.id);
                        }}
                      >
                        Geri al
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.primaryBtn}`}
                      disabled={!isDirty}
                      onClick={() => void onSaveDraft(current)}
                    >
                      Taslağı kaydet
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={publishDisabled}
                      title={publishReason}
                      onClick={() => void onPublishDraft(savedDraft.id)}
                    >
                      Siteye ekle
                    </button>
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.dangerBtn}`}
                      onClick={() => {
                        onRequestDelete(`"${title}" taslağı silinsin mi?`, () => {
                          void onDeleteDraft(savedDraft.id);
                        });
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
                {publishReason && <p className={styles.badgeMuted}>{publishReason}</p>}

                {current.list === "projects" ? (
                  <div className={styles.sectionStack}>
                    <LocalizedField
                      label="Proje adı"
                      value={isLocalizedValue(entryObj.name) ? entryObj.name : { tr: "", en: "" }}
                      onChange={(nextName) => {
                        const prevName = isLocalizedValue(entryObj.name) ? entryObj.name : { tr: "", en: "" };
                        const prevSlug = isLocalizedValue(entryObj.slug) ? entryObj.slug : { tr: "", en: "" };
                        const prevSuggested = slugifyTurkish(prevName.tr);
                        const nextSuggested = slugifyTurkish(nextName.tr);
                        const nextSlug = { ...prevSlug };
                        if (nextSuggested && (prevSlug.tr === "" || prevSlug.tr === prevSuggested || prevSlug.tr === current.id)) {
                          nextSlug.tr = nextSuggested;
                        }
                        if (nextSuggested && (prevSlug.en === "" || prevSlug.en === prevSuggested || prevSlug.en === current.id)) {
                          nextSlug.en = nextSuggested;
                        }
                        onEditDraft({
                          ...current,
                          entry: { ...entryObj, name: nextName, slug: nextSlug },
                          changed: new Date().toISOString().slice(0, 16).replace("T", " "),
                        });
                      }}
                    />
                    <LocalizedField
                      label="Sayfa adresi"
                      value={isLocalizedValue(entryObj.slug) ? entryObj.slug : { tr: "", en: "" }}
                      onChange={(v) => updateEntry(["draft", "slug"], v)}
                    />
                    <LocalizedField
                      label="Açıklama"
                      value={isLocalizedValue(entryObj.description) ? entryObj.description : { tr: "", en: "" }}
                      multiline
                      onChange={(v) => updateEntry(["draft", "description"], v)}
                    />
                    <LocalizedField
                      label="Rol (isteğe bağlı)"
                      value={isLocalizedValue(entryObj.role) ? entryObj.role : { tr: "", en: "" }}
                      optional
                      onChange={(v) => updateEntry(["draft", "role"], v)}
                    />
                    <LocalizedField
                      label="Ekip (isteğe bağlı)"
                      value={isLocalizedValue(entryObj.team) ? entryObj.team : { tr: "", en: "" }}
                      optional
                      onChange={(v) => updateEntry(["draft", "team"], v)}
                    />
                    <MediaField
                      label="Örnek görsel (taslak klasöründe kalır)"
                      kind="image"
                      draft
                      src={
                        Array.isArray(entryObj.screenshots) && isRecord(entryObj.screenshots[0]) && typeof entryObj.screenshots[0].src === "string"
                          ? entryObj.screenshots[0].src
                          : ""
                      }
                      media={media}
                      onUpload={onUpload}
                      onChangeSrc={(src, f) => {
                        const next = src
                          ? [{ id: newId("ekran"), src, width: f?.width ?? 1200, height: f?.height ?? 750, alt: { tr: "", en: "" } }]
                          : [];
                        updateEntry(["draft", "screenshots"], next);
                      }}
                    />
                  </div>
                ) : (
                  <SchemaForm
                    rootPath={["draft"]}
                    schema={itemSchema}
                    value={current.entry}
                    onChange={updateEntry}
                    dirtyPaths={new Set<string>()}
                    problems={[] as readonly Problem[]}
                    onRequestDelete={onRequestDelete}
                    onUndoableDelete={onUndoableDelete}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
