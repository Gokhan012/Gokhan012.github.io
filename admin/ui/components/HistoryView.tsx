import type { Version } from "../../api.ts";
import styles from "./Layout.module.css";

export interface HistoryViewProps {
  versions: readonly Version[];
  onRestore: (commit: string) => Promise<void>;
  onRequestConfirm: (label: string, confirm: () => void) => void;
}

/** Content commit history with one-click restore as a new commit. */
export function HistoryView({ versions, onRestore, onRequestConfirm }: HistoryViewProps) {
  return (
    <div className={styles.sectionStack}>
      <h2 className={styles.groupTitle}>İçerik geçmişi ({versions.length})</h2>
      <p className={styles.badgeMuted}>
        Önceki bir sürüme döndüğünüzde içerik yeni bir kayıt olarak geri getirilir; bir sonraki &ldquo;Gönder&rdquo; ile
        paylaşılır.
      </p>
      <div className={styles.list}>
        {versions.map((v) => (
          <div key={v.commit} className={styles.listItem}>
            <div className={styles.listItemBar}>
              <div>
                <span className={styles.listItemTitle}>{v.summary}</span>
                <p className={styles.badgeMuted}>
                  <code>{v.commit}</code> · {v.date}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onRequestConfirm(`"${v.summary}" (${v.commit}) sürümüne dönülsün mü?`, () => {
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
