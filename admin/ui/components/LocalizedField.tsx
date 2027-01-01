import { useId } from "react";

import type { Problem } from "../../api.ts";
import styles from "./Layout.module.css";

export interface LocalizedFieldProps {
  label: string;
  value: { tr: string; en: string };
  onChange: (next: { tr: string; en: string }) => void;
  multiline?: boolean | undefined;
  maxLength?: number | undefined;
  optional?: boolean | undefined;
  dirty?: boolean | undefined;
  problems?: readonly Problem[] | undefined;
  pathId?: string | undefined;
}

/** Side-by-side Turkish and English text input with missing-language badge (only for required fields), dirty mark, and character limit. */
export function LocalizedField({
  label,
  value,
  onChange,
  multiline,
  maxLength,
  optional = false,
  dirty,
  problems = [],
  pathId,
}: LocalizedFieldProps) {
  const baseId = useId();
  const trFilled = value.tr.trim().length > 0;
  const enFilled = value.en.trim().length > 0;
  const missingLabel = optional
    ? null
    : trFilled && !enFilled
      ? "İngilizcesi eksik"
      : !trFilled && enFilled
        ? "Türkçesi eksik"
        : null;

  const renderInput = (lang: "tr" | "en", langName: string) => {
    const id = `${baseId}-${lang}`;
    const text = value[lang];
    const common = {
      id,
      value: text,
      maxLength,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        onChange({ ...value, [lang]: e.target.value });
      },
    };
    return (
      <div className={styles.langCol}>
        <label className={styles.langTag} htmlFor={id}>
          {langName}
          {maxLength ? ` (${String(text.length)}/${String(maxLength)})` : ""}
        </label>
        {multiline ? <textarea {...common} /> : <input type="text" {...common} />}
      </div>
    );
  };

  return (
    <div className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={pathId}>
      <div className={styles.fieldHeader}>
        <span className={styles.fieldLabel}>{label}</span>
        <div className={styles.badges}>
          {dirty && <span className={styles.badgeDirty}>Değişti</span>}
          {optional && <span className={styles.badgeMuted}>İsteğe bağlı</span>}
          {missingLabel && <span className={styles.badgeMissing}>{missingLabel}</span>}
        </div>
      </div>
      <div className={styles.bilingual}>
        {renderInput("tr", "Türkçe")}
        {renderInput("en", "İngilizce")}
      </div>
      {problems.map((p, i) => (
        <p key={`${p.message}-${String(i)}`} className={styles.problemText} role="alert">
          {p.message}
        </p>
      ))}
    </div>
  );
}
