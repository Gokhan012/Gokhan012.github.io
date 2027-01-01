import { useEffect, useRef, useState } from "react";

import type { Change, Job, MediaFile } from "../../api.ts";
import styles from "./Layout.module.css";

export interface SendDialogProps {
  open: boolean;
  onClose: () => void;
  loadChanges: () => Promise<{ changes: readonly Change[]; files: readonly string[] }>;
  startSend: () => Promise<Job>;
  pollJob: () => Promise<Job | null>;
  unusedMedia: readonly MediaFile[];
  missingTranslations: number;
  hasUnsavedChanges: boolean;
}

const STEP_LABELS: Record<Job["steps"][number]["state"], string> = {
  waiting: "Bekliyor",
  running: "Çalışıyor...",
  done: "Tamamlandı",
  failed: "Hata",
};

/** Modal dialog showing human-readable changes before committing & pushing to `develop`, then live job steps. */
export function SendDialog({
  open,
  onClose,
  loadChanges,
  startSend,
  pollJob,
  unusedMedia,
  missingTranslations,
  hasUnsavedChanges,
}: SendDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [changes, setChanges] = useState<readonly Change[]>([]);
  const [files, setFiles] = useState<readonly string[]>([]);
  const [loading, setLoading] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      setJob(null);
      setError(null);
      setLoading(true);
      loadChanges()
        .then((res) => {
          setChanges(res.changes);
          setFiles(res.files);
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "Değişiklikler alınamadı.");
        })
        .finally(() => {
          setLoading(false);
        });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, loadChanges]);

  useEffect(() => {
    if (!open || !job || job.finished) return;
    const timer = window.setInterval(() => {
      pollJob()
        .then((next) => {
          if (next) setJob(next);
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "İşlem durumu alınamadı.");
        });
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [open, job, pollJob]);

  const handleStart = async () => {
    setError(null);
    try {
      const started = await startSend();
      setJob(started);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gönderme başlatılamadı.");
    }
  };

  const blocked = hasUnsavedChanges || missingTranslations > 0;

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="send-title" onClose={onClose}>
      <div className={styles.sectionStack}>
        <h2 id="send-title" className={styles.groupTitle}>
          Değişiklikleri gönder (develop)
        </h2>

        {hasUnsavedChanges && (
          <p className={styles.warningBox}>Önce &ldquo;Kaydet&rdquo; ile kaydedilmemiş değişiklikleri kaydedin.</p>
        )}

        {missingTranslations > 0 && (
          <p className={styles.warningBox}>
            {missingTranslations} alanda bir dil eksik. Göndermeden önce eksik çevirileri tamamlayın.
          </p>
        )}

        {unusedMedia.length > 0 && (
          <div className={styles.warningBox}>
            <p>
              <strong>Kullanılmayan dosyalar ({unusedMedia.length}):</strong>{" "}
              {unusedMedia.map((m) => m.src).join(", ")}. İsterseniz Dosyalar sekmesinden silebilirsiniz.
            </p>
          </div>
        )}

        {error && (
          <p className={styles.errorBox} role="alert">
            {error}
          </p>
        )}

        {!job ? (
          <>
            {loading ? (
              <p>Değişiklikler okunuyor...</p>
            ) : (
              <>
                <p className={styles.badgeMuted}>
                  Güncellenecek dosyalar: {files.length > 0 ? files.join(", ") : "Yok"}
                </p>
                <div className={styles.list}>
                  {changes.map((c, i) => (
                    <div key={`${c.place}-${String(i)}`} className={styles.listItem}>
                      <strong>{c.place}</strong>
                      <p className={styles.badgeMuted}>Önce: {c.before}</p>
                      <p>Sonra: {c.after}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
            <div className={styles.dialogActions}>
              <button type="button" onClick={onClose}>
                Vazgeç
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={loading || blocked}
                onClick={() => void handleStart()}
              >
                Gönder
              </button>
            </div>
          </>
        ) : (
          <>
            <ol className={styles.list}>
              {job.steps.map((step) => (
                <li key={step.name} className={styles.listItem}>
                  <div className={styles.fieldHeader}>
                    <strong>{step.name}</strong>
                    <span>{STEP_LABELS[step.state]}</span>
                  </div>
                  {step.detail && <p className={styles.badgeMuted}>{step.detail}</p>}
                </li>
              ))}
            </ol>
            {job.finished && job.commit && (
              <p className={styles.okBox} role="status">
                Tamamlandı. Yeni kayıt: <code>{job.commit}</code>
              </p>
            )}
            <div className={styles.dialogActions}>
              <button type="button" className={styles.primaryBtn} disabled={!job.finished} onClick={onClose}>
                Kapat
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
