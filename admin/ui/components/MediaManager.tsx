import { useRef, useState } from "react";

import type { MediaFile } from "../../api.ts";
import type { UploadOptions } from "../client.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";

export interface MediaManagerProps {
  media: readonly MediaFile[];
  onUpload: (file: File, options: UploadOptions, alt: { tr: string; en: string }) => Promise<{ file: MediaFile; removed: string }>;
  onDelete: (src: string) => Promise<void>;
  onRequestDelete: (label: string, confirm: () => void) => void;
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${String(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

/** Drag-and-drop and button file uploader with bilingual alt text, PDF public warning, and metadata removal report. */
export function MediaManager({ media, onUpload, onDelete, onRequestDelete }: MediaManagerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [alt, setAlt] = useState({ tr: "", en: "" });
  const [pdfConfirmed, setPdfConfirmed] = useState(false);
  const [asDraft, setAsDraft] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastReport, setLastReport] = useState<{ src: string; removed: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isPdf = pendingFile ? pendingFile.name.toLowerCase().endsWith(".pdf") : false;
  const canSubmit = Boolean(pendingFile && !busy && (!isPdf || pdfConfirmed));

  const acceptFile = (file: File | undefined) => {
    if (!file) return;
    setPendingFile(file);
    setPdfConfirmed(false);
    setError(null);
  };

  const handleUpload = async () => {
    if (!pendingFile || !canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      const result = await onUpload(
        pendingFile,
        { name: pendingFile.name, understood: isPdf ? pdfConfirmed : undefined, draft: asDraft },
        alt,
      );
      setLastReport({ src: result.file.src, removed: result.removed });
      setPendingFile(null);
      setAlt({ tr: "", en: "" });
      setPdfConfirmed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dosya yüklenemedi; yazdıkların kaybolmadı.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.sectionStack}>
      <div
        className={`${styles.listItem} ${dragging ? styles.listItemDragging : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          acceptFile(e.dataTransfer.files[0]);
        }}
      >
        <h2 className={styles.groupTitle}>Dosya yükle</h2>
        <p>Görsel, video veya PDF dosyasını buraya sürükleyip bırakabilir ya da seçebilirsin.</p>
        <div className={styles.rowActions}>
          <input
            ref={inputRef}
            type="file"
            accept="image/*,video/mp4,video/webm,application/pdf"
            hidden
            onChange={(e) => {
              acceptFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => {
              inputRef.current?.click();
            }}
          >
            Dosya seç
          </button>
          {pendingFile && (
            <span>
              Seçilen: <strong>{pendingFile.name}</strong> ({formatBytes(pendingFile.size)})
            </span>
          )}
        </div>

        {pendingFile && (
          <>
            <LocalizedField label="Alternatif metin (her iki dilde)" value={alt} onChange={setAlt} optional />

            <label className={styles.switchRow}>
              <input
                type="checkbox"
                checked={asDraft}
                onChange={(e) => {
                  setAsDraft(e.target.checked);
                }}
              />
              <span>Yalnızca bu bilgisayardaki taslaklara yükle</span>
            </label>

            {isPdf && (
              <div className={styles.warningBox} role="alert">
                <p>
                  <strong>PDF uyarısı:</strong> Bu PDF dosyasındaki her bilgi (örneğin telefon numarası, ev adresi,
                  e-posta veya belge bilgileri) herkese açık hale gelir ve otomatik silinmez.
                </p>
                <label className={styles.switchRow}>
                  <input
                    type="checkbox"
                    checked={pdfConfirmed}
                    onChange={(e) => {
                      setPdfConfirmed(e.target.checked);
                    }}
                  />
                  <span>PDF içindeki bilgilerin herkese açık olacağını anladım.</span>
                </label>
              </div>
            )}

            <div className={styles.rowActions}>
              <button type="button" className={styles.primaryBtn} disabled={!canSubmit} onClick={() => void handleUpload()}>
                {busy ? "Yükleniyor..." : "Yükle"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingFile(null);
                  setPdfConfirmed(false);
                }}
              >
                Vazgeç
              </button>
            </div>
          </>
        )}

        {error && (
          <p className={styles.errorBox} role="alert">
            {error}
          </p>
        )}

        {lastReport && (
          <div className={styles.okBox} role="status">
            <p>
              <strong>Yüklendi:</strong> {lastReport.src.split("/").at(-1)}
            </p>
            <p>{lastReport.removed}</p>
          </div>
        )}
      </div>

      <div className={styles.group}>
        <h2 className={styles.groupTitle}>Yüklü dosyalar ({media.length})</h2>
        <div className={styles.list}>
          {media.map((file) => (
            <div key={file.src} className={styles.listItem}>
              <div className={styles.listItemBar}>
                <span className={styles.listItemTitle}>
                  {file.src.split("/").at(-1)} {file.draft ? "(Taslak)" : ""}
                </span>
                <button
                  type="button"
                  className={`${styles.smallBtn} ${styles.dangerBtn}`}
                  disabled={file.usedBy.length > 0}
                  title={
                    file.usedBy.length > 0
                      ? "Kullanımda olduğu için silinemez; önce ilgili yerlerden kaldır."
                      : undefined
                  }
                  onClick={() => {
                    onRequestDelete(`"${file.src.split("/").at(-1) ?? file.src}" silinsin mi?`, () => {
                      void onDelete(file.src);
                    });
                  }}
                >
                  Sil
                </button>
              </div>
              <p className={styles.badgeMuted}>
                Boyut: {formatBytes(file.bytes)}
                {file.width && file.height ? ` · ${String(file.width)}×${String(file.height)} px` : ""}
              </p>
              <p>
                {file.usedBy.length > 0 ? (
                  <>
                    Kullanıldığı yerler: {file.usedBy.join(", ")}.{" "}
                    <span className={styles.badgeMuted}>Kullanımda olduğu için silinemez.</span>
                  </>
                ) : (
                  <span className={styles.badgeMissing}>Hiçbir yerde kullanılmıyor</span>
                )}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
