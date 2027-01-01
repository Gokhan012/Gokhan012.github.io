import type { Draft } from "../../api.ts";
import { isLocalizedValue, isRecord } from "../logic/content.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface DraftsViewProps {
  drafts: readonly Draft[];
  onSaveDraft: (draft: Draft) => Promise<void>;
  onDeleteDraft: (id: string) => Promise<void>;
  onPublishDraft: (id: string) => Promise<void>;
  onRequestDelete: (label: string, confirm: () => void) => void;
}

const LIST_LABELS: Record<Draft["list"], string> = {
  projects: "Proje taslağı",
  certificates: "Sertifika taslağı",
  experience: "Deneyim taslağı",
  skills: "Yetenek taslağı",
};

/** Local-only drafts stored outside git (`admin/drafts/`). Moved to public JSON only on "Siteye ekle". */
export function DraftsView({ drafts, onSaveDraft, onDeleteDraft, onPublishDraft, onRequestDelete }: DraftsViewProps) {
  const createDraft = (list: Draft["list"]) => {
    const id = `taslak-${String(Date.now()).slice(-5)}`;
    const draft: Draft = {
      id,
      list,
      entry: {
        id,
        visible: false,
        name: { tr: "Yeni taslak", en: "" },
        summary: { tr: "", en: "" },
      },
      changed: new Date().toISOString().slice(0, 16).replace("T", " "),
    };
    void onSaveDraft(draft);
  };

  return (
    <div className={styles.sectionStack}>
      <PublicRepoWarning />

      <div className={styles.fieldHeader}>
        <h2 className={styles.groupTitle}>Yerel taslaklar ({drafts.length})</h2>
        <div className={styles.rowActions}>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              createDraft("projects");
            }}
          >
            + Yeni proje taslağı
          </button>
          <button
            type="button"
            onClick={() => {
              createDraft("experience");
            }}
          >
            + Deneyim taslağı
          </button>
        </div>
      </div>

      {drafts.length === 0 ? (
        <p className={styles.badgeMuted}>Henüz taslak yok. Hazır olmayan içerikleri burada güvenle tutabilirsiniz.</p>
      ) : (
        <div className={styles.list}>
          {drafts.map((draft) => {
            const entry = isRecord(draft.entry) ? draft.entry : {};
            const name = isLocalizedValue(entry.name) ? entry.name : { tr: draft.id, en: "" };
            const summary = isLocalizedValue(entry.summary) ? entry.summary : { tr: "", en: "" };
            return (
              <div key={draft.id} className={styles.listItem}>
                <div className={styles.listItemBar}>
                  <div>
                    <span className={styles.listItemTitle}>{name.tr || draft.id}</span>
                    <p className={styles.badgeMuted}>
                      {LIST_LABELS[draft.list]} · Son değişiklik: {draft.changed}
                    </p>
                  </div>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.primaryBtn}
                      onClick={() => {
                        void onPublishDraft(draft.id);
                      }}
                    >
                      Siteye ekle
                    </button>
                    <button
                      type="button"
                      className={styles.dangerBtn}
                      onClick={() => {
                        onRequestDelete(`"${name.tr || draft.id}" taslağı silinsin mi?`, () => {
                          void onDeleteDraft(draft.id);
                        });
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
                <LocalizedField
                  label="Başlık / Ad"
                  value={name}
                  onChange={(next) => {
                    void onSaveDraft({ ...draft, entry: { ...entry, name: next } });
                  }}
                />
                <LocalizedField
                  label="Kısa özet"
                  value={summary}
                  multiline
                  onChange={(next) => {
                    void onSaveDraft({ ...draft, entry: { ...entry, summary: next } });
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
