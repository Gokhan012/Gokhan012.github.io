import type { Version } from "../../api.ts";
import styles from "./Layout.module.css";

export interface HistoryViewProps {
  versions: readonly Version[];
  hasUnsavedChanges: boolean;
  onRestore: (commit: string) => Promise<void>;
  onRequestConfirm: (label: string, confirm: () => void) => void;
}

/** The records the panel makes itself. Others were made while the site was being built, in English. */
const OWN: readonly (readonly [RegExp, string])[] = [
  [/^Update portfolio content$/, "Panelden gönderildi"],
  [/^Restore portfolio content from /, "Önceki sürüme dönüldü"],
];
const title = (summary: string) => OWN.find(([pattern]) => pattern.test(summary))?.[1] ?? "Panel dışından değişiklik";
const day = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short" });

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
                <span className={styles.listItemTitle} title={v.summary}>
                  {title(v.summary)}
                </span>
                <p className={styles.badgeMuted}>
                  {day.format(new Date(v.date))}
                  {v.places.length > 0 ? ` · ${v.places.join(", ")}` : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={hasUnsavedChanges}
                title={hasUnsavedChanges ? "Önce kaydedilmemiş değişiklikleri kaydet veya geri al." : undefined}
                onClick={() => {
                  onRequestConfirm(`${day.format(new Date(v.date))} tarihli sürüme dönülsün mü?`, () => {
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
