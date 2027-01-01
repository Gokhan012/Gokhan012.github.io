import type { Content, Draft, Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, setAtPath, type PathSegment } from "../logic/content.ts";
import { readablePath } from "../logic/labels.ts";
import { newId } from "../logic/list.ts";
import { emptyEntry, type JsonSchema } from "../logic/schema.ts";
import styles from "./Layout.module.css";
import { ProjectEntry } from "./ProjectEntry.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";
import { SchemaForm } from "./SchemaForm.tsx";

export interface DraftsViewProps {
  drafts: readonly Draft[];
  editedDrafts: Record<string, Draft>;
  /** The open draft, with the edits that are not saved yet. */
  current: Draft | null;
  onOpen: (id: string) => void;
  /** Of the open draft; their paths start with "draft". */
  problems: readonly Problem[];
  schemas: Record<keyof Content, JsonSchema>;
  hasUnsavedContent: boolean;
  onEditDraft: (draft: Draft) => void;
  onSaveDraft: (draft: Draft) => Promise<void>;
  onRevertDraft: (id: string) => void;
  onDeleteDraft: (id: string) => Promise<void>;
  onPublishDraft: (id: string) => Promise<void>;
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (
    message: string,
    draft: Draft,
    path: readonly PathSegment[],
    index: number,
    removed: unknown,
  ) => void;
}

const NOTHING: ReadonlySet<string> = new Set<string>();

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

/** Entries that exist only on this computer. One is open at a time and has all the fields of the site. */
export function DraftsView({
  drafts,
  editedDrafts,
  current,
  onOpen,
  problems,
  schemas,
  hasUnsavedContent,
  onEditDraft,
  onSaveDraft,
  onRevertDraft,
  onDeleteDraft,
  onPublishDraft,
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
    onOpen(id);
    void onSaveDraft(draft);
  };

  const isDirty = current !== null && current.id in editedDrafts;
  const errors = problems.filter((p) => p.kind === "error");
  const itemSchema = current && itemSchemaForDraft(current.list, schemas);
  const waitsFor = isDirty
    ? "Önce taslağı kaydet."
    : hasUnsavedContent
      ? "Önce kaydedilmemiş değişiklikleri kaydet."
      : errors.length > 0
        ? "Önce aşağıda işaretli alanları düzelt."
        : null;
  const edit = (path: readonly PathSegment[], next: unknown) => {
    if (current) onEditDraft({ ...current, entry: setAtPath(current.entry, path.slice(1), next) });
  };
  const Entry = current?.list === "projects" ? ProjectEntry : SchemaForm;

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

      {!current && <p className={styles.badgeMuted}>Henüz taslak yok. Hazır olmayan kayıtları burada tutabilirsin.</p>}

      {current && itemSchema && (
        <>
          <div className={styles.tabs} role="tablist" aria-label="Taslak listesi">
            {drafts.map((draft) => (
              <button
                key={draft.id}
                type="button"
                role="tab"
                aria-selected={draft.id === current.id}
                className={draft.id === current.id ? styles.tabActive : undefined}
                onClick={() => {
                  onOpen(draft.id);
                }}
              >
                {draftTitle(editedDrafts[draft.id] ?? draft)}
                {draft.id in editedDrafts ? " (kaydedilmedi)" : ""}
              </button>
            ))}
          </div>

          <div key={current.id} className={styles.listItem}>
            <div className={styles.listItemBar}>
              <div>
                <span className={styles.listItemTitle}>{draftTitle(current)}</span>
                <p className={styles.badgeMuted}>
                  {LIST_LABELS[current.list]} · yalnızca bu bilgisayarda{isDirty ? " · kaydedilmedi" : ""}
                </p>
              </div>
              <div className={styles.rowActions}>
                {isDirty && (
                  <button
                    type="button"
                    className={styles.smallBtn}
                    onClick={() => {
                      onRevertDraft(current.id);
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
                  disabled={waitsFor !== null}
                  title={waitsFor ?? undefined}
                  onClick={() => {
                    onRequestDelete(
                      `"${draftTitle(current)}" site verilerine eklensin mi? Bundan sonra herkes okuyabilir.`,
                      () => void onPublishDraft(current.id),
                    );
                  }}
                >
                  Siteye ekle
                </button>
                <button
                  type="button"
                  className={`${styles.smallBtn} ${styles.dangerBtn}`}
                  onClick={() => {
                    onRequestDelete(`"${draftTitle(current)}" taslağı silinsin mi? Bu geri alınamaz.`, () => {
                      void onDeleteDraft(current.id);
                    });
                  }}
                >
                  Taslağı sil
                </button>
              </div>
            </div>
            {waitsFor && <p className={styles.badgeMuted}>“Siteye ekle” için: {waitsFor}</p>}
            {errors.length > 0 && (
              <ul className={styles.warningBox} aria-label="Eksik alanlar">
                {errors.map((p) => (
                  <li key={p.path.join(".") + p.message}>
                    {readablePath(p.path.slice(1), itemSchema) || LIST_LABELS[current.list]}: {p.message}
                  </li>
                ))}
              </ul>
            )}

            <Entry
              rootPath={["draft"]}
              schema={itemSchema}
              value={current.entry}
              onChange={edit}
              dirtyPaths={NOTHING}
              problems={problems}
              onRequestDelete={onRequestDelete}
              onUndoableDelete={(message, path, index, removed) => {
                onUndoableDelete(message, current, path.slice(1), index, removed);
              }}
              draft
            />
          </div>
        </>
      )}
    </div>
  );
}
