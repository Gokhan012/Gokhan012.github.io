import { useRef, useState } from "react";

import type { MediaFile, Problem } from "../../api.ts";
import { useFormTools } from "./context.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";

export interface MediaFieldProps {
  label: string;
  kind: "image" | "pdf" | "video";
  src: string;
  alt?: { tr: string; en: string } | undefined;
  onChangeSrc: (src: string, file?: MediaFile) => void;
  onChangeAlt?: ((next: { tr: string; en: string }) => void) | undefined;
  problems?: readonly Problem[] | undefined;
  draft?: boolean | undefined;
  dirty?: boolean | undefined;
  pathId?: string | undefined;
}

const ACCEPT: Record<MediaFieldProps["kind"], string> = {
  image: "image/jpeg,image/png,image/webp,image/avif",
  pdf: "application/pdf",
  video: "video/mp4,video/webm",
};

/** Inline media picker + drag-and-drop uploader right at the field (no hand-typed paths). */
export function MediaField({
  label,
  kind,
  src,
  alt,
  onChangeSrc,
  onChangeAlt,
  problems = [],
  draft = false,
  dirty,
  pathId,
}: MediaFieldProps) {
  const { media, mediaBase, upload } = useFormTools();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pendingPdf, setPendingPdf] = useState<File | null>(null);
  const [pdfConfirmed, setPdfConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const matchingMedia = media.filter((m) => m.kind === kind && (draft || !m.draft));

  const performUpload = async (file: File, understood?: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await upload(file, { name: file.name, understood, draft });
      onChangeSrc(res.file.src, res.file);
      setNotice(res.removed);
      setPendingPdf(null);
      setPdfConfirmed(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Dosya yüklenemedi; yazdıkların kaybolmadı.");
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    if (kind === "pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      setPendingPdf(file);
      setPdfConfirmed(false);
      return;
    }
    void performUpload(file);
  };

  return (
    <div
      className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`}
      data-field-path={pathId}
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
        handleFile(e.dataTransfer.files[0]);
      }}
    >
      <div className={styles.fieldHeader}>
        <span className={styles.fieldLabel}>{label}</span>
        {dirty && <span className={styles.badgeDirty}>Değişti</span>}
      </div>

      <div className={`${styles.listItem} ${dragging ? styles.listItemDragging : ""}`}>
        <div className={styles.rowActions}>
          {src ? (
            kind === "image" ? (
              <img
                src={mediaBase + src}
                alt={alt?.tr || label}
                style={{ width: 64, height: 48, objectFit: "cover", borderRadius: 6, border: "1px solid var(--line)" }}
              />
            ) : (
              <span className={styles.badgeMuted}>{src.split("/").at(-1)}</span>
            )
          ) : (
            <span className={styles.badgeMuted}>Dosya seçilmedi (sürükleyip bırakabilirsin)</span>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT[kind]}
            hidden
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            className={styles.smallBtn}
            onClick={() => {
              setPickerOpen((v) => !v);
            }}
          >
            {pickerOpen ? "Listeyi gizle" : "Dosya seç"}
          </button>
          <button
            type="button"
            className={styles.smallBtn}
            disabled={busy}
            onClick={() => {
              inputRef.current?.click();
            }}
          >
            {busy ? "Yükleniyor…" : "Yeni yükle"}
          </button>
          {src && (
            <button
              type="button"
              className={`${styles.smallBtn} ${styles.dangerBtn}`}
              onClick={() => {
                onChangeSrc("");
              }}
            >
              Kaldır
            </button>
          )}
        </div>

        {pickerOpen && (
          <div className={styles.rowActions} role="group" aria-label={`${label} yüklü dosyalar`}>
            {matchingMedia.length === 0 ? (
              <span className={styles.badgeMuted}>Bu türde yüklü dosya yok.</span>
            ) : (
              matchingMedia.map((m) => (
                <button
                  key={m.src}
                  type="button"
                  className={`${styles.smallBtn} ${m.src === src ? styles.tabActive : ""}`}
                  onClick={() => {
                    onChangeSrc(m.src, m);
                    setPickerOpen(false);
                  }}
                >
                  {m.src.split("/").at(-1)}
                </button>
              ))
            )}
          </div>
        )}

        {pendingPdf && (
          <div className={styles.warningBox} role="alert">
            <p>
              <strong>PDF uyarısı:</strong> Bu dosyadaki her bilgi (telefon, adres, e-posta gibi) herkese açık hale
              gelir ve otomatik silinmez.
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
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={!pdfConfirmed || busy}
                onClick={() => void performUpload(pendingPdf, true)}
              >
                PDF dosyasını yükle
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingPdf(null);
                  setPdfConfirmed(false);
                }}
              >
                Vazgeç
              </button>
            </div>
          </div>
        )}

        {problems.map((p) => (
          <p key={p.message} className={styles.problemText} role="alert">
            {p.message}
          </p>
        ))}
        {error && (
          <p className={styles.errorBox} role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className={styles.okBox} role="status">
            {notice}
          </p>
        )}

        {alt && onChangeAlt && (
          <LocalizedField label="Alternatif metin (alt)" value={alt} onChange={onChangeAlt} optional={!src} />
        )}
      </div>
    </div>
  );
}
