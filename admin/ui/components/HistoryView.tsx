import type { Version } from "../../api.ts";
import styles from "./Layout.module.css";

export interface HistoryViewProps {
  versions: readonly Version[];
  hasUnsavedChanges: boolean;
  onRestore: (commit: string) => Promise<void>;
  onRequestConfirm: (label: string, confirm: () => void) => void;
}

/** Content commit history with one-click restore (disabled while unsaved edits exist). */
export function HistoryView({ versions, hasUnsavedChanges, onRestore, onRequestConfirm }: HistoryViewProps) {
  return (
    <div className={styles.sectionStack}>
      <h2 className={styles.groupTitle}>İçerik geçmişi ({versions.length})</h2>
      <p className={styles.badgeMuted}>
        Önceki bir sürüme döndüğünde içerik yeni bir kayıt olarak geri getirilir; bir sonraki &ldquo;Gönder&rdquo; ile
        paylaşılır.
      </p>
      {hasUnsavedChanges && (
        <p className={styles.warningBox}>
          Kaydedilmemiş değişikliklerin var. Bir sürüme dönmeden önce üstten kaydet veya geri al.
        </p>
      )}
      <div className={styles.list}>
        {versions.map((v) => (
          <div key={v.commit} className={styles.listItem}>
            <div className={styles.listItemBar}>
              <div>
                <span className={styles.listItemTitle}>{v.summary}</span>
                <p className={styles.badgeMuted}>
                  {v.date}
                  {v.places.length > 0 ? ` · ${v.places.join(", ")}` : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={hasUnsavedChanges}
                title={hasUnsavedChanges ? "Önce kaydedilmemiş değişiklikleri kaydet veya geri al." : undefined}
                onClick={() => {
                  onRequestConfirm(`"${v.summary}" sürümüne dönülsün mü?`, () => {
                    void onRestore(v.commit);
                  });
                }}
              >
                Bu sürüme dön
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
