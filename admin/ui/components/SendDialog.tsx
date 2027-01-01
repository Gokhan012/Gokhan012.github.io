import { useEffect, useRef, useState } from "react";

import type { Change, Job, MediaFile } from "../../api.ts";
import styles from "./Layout.module.css";

export interface SendDialogProps {
  open: boolean;
  onClose: () => void;
  /** The job is over, sent or not. */
  onFinished: () => void;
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

/** Modal dialog showing human-readable changes before sending, then live job steps. */
export function SendDialog({
  open,
  onClose,
  onFinished,
  loadChanges,
  startSend,
  pollJob,
  unusedMedia,
  missingTranslations,
  hasUnsavedChanges,
}: SendDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [changes, setChanges] = useState<readonly Change[]>([]);
  const [loading, setLoading] = useState(false);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // Opened again while it is still sending: go on showing that.
      setJob((current) => (current && !current.finished ? current : null));
      setError(null);
      setLoading(true);
      loadChanges()
        .then((res) => {
          setChanges(res.changes);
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
    if (!job || job.finished) return;
    const timer = window.setInterval(() => {
      pollJob()
        .then((next) => {
          if (!next) return;
          setJob(next);
          if (next.finished) onFinished();
        })
        .catch((err: unknown) => {
          setError(err instanceof Error ? err.message : "İşlem durumu alınamadı.");
        });
    }, 1000);
    return () => {
      window.clearInterval(timer);
    };
  }, [job, pollJob, onFinished]);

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
          Değişiklikleri gönder
        </h2>

        {hasUnsavedChanges && (
          <p className={styles.warningBox}>Önce &ldquo;Kaydet&rdquo; ile kaydedilmemiş değişikliklerini kaydet.</p>
        )}

        {missingTranslations > 0 && (
          <p className={styles.warningBox}>
            {missingTranslations} alanda bir dil eksik. Göndermeden önce eksik çevirileri tamamla.
          </p>
        )}

        {unusedMedia.length > 0 && (
          <div className={styles.warningBox}>
            <p>
              <strong>Kullanılmayan dosyalar ({unusedMedia.length}):</strong>{" "}
              {unusedMedia.map((m) => m.src.split("/").at(-1)).join(", ")}. İstersen Dosyalar bölümünden silebilirsin.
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
            ) : changes.length === 0 ? (
              <p className={styles.badgeMuted}>Gönderilecek yeni değişiklik görünmüyor.</p>
            ) : (
              <div className={styles.list}>
                {changes.map((c, i) => (
                  <div key={`${c.place}-${String(i)}`} className={styles.listItem}>
                    <strong>{c.place}</strong>
                    <p className={styles.badgeMuted}>Önce: {c.before}</p>
                    <p>Sonra: {c.after}</p>
                  </div>
                ))}
              </div>
            )}
            <div className={styles.dialogActions}>
              <button type="button" onClick={onClose}>
                Vazgeç
              </button>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={loading || blocked || (error !== null && changes.length === 0)}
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
            {job.error && (
              <p className={styles.errorBox} role="alert">
                {job.error}
              </p>
            )}
            {job.finished && !job.error && (
              <p className={styles.okBox} role="status">
                Tamamlandı. Değişiklikler gönderildi.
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
