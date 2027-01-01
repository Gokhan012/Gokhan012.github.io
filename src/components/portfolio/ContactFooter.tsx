import { useEffect, useRef, useState } from "react";

import { useSite } from "../../shell/site";
import styles from "./ContactFooter.module.css";

type SubjectKey = "proje" | "staj" | "is";
type CopyState = "idle" | "copied" | "failed";

const SUBJECT_KEYS: readonly SubjectKey[] = ["proje", "staj", "is"];

export function ContactFooter() {
  const { text, setQuickViewOpen } = useSite();
  const copy = text.portfolio.contact;

  const [subject, setSubject] = useState<SubjectKey>("proje");
  const [note, setNote] = useState("");
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const timerRef = useRef<number>(0);

  useEffect(() => {
    return () => window.clearTimeout(timerRef.current);
  }, []);

  const copyAddress = async () => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(copy.email);
      ok = true;
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = copy.email;
      textarea.style.cssText = "position:fixed;opacity:0";
      document.body.append(textarea);
      textarea.select();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
      textarea.remove();
    }

    setCopyState(ok ? "copied" : "failed");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopyState("idle"), 2200);
  };

  const mailtoHref = `mailto:${copy.email}?subject=${encodeURIComponent(
    copy.subjects[subject],
  )}&body=${encodeURIComponent(note)}`;

  const copyLabel =
    copyState === "copied" ? copy.copied : copyState === "failed" ? copy.copyFailed : copy.copy;

  return (
    <footer id="iletisim" className={styles.footer}>
      <div className={styles.inner}>
        <div>
          <h2>{copy.title}</h2>
          <p className={styles.lead}>{copy.lead}</p>
          <div className={styles.actions}>
            <button type="button" id="kop" onClick={copyAddress}>
              {copyLabel}
            </button>
            <a className={styles.alt} href={copy.githubHref} target="_blank" rel="noopener">
              {copy.githubLabel}
            </a>
            <button
              type="button"
              className={`${styles.quickBtn} ozetac`}
              onClick={(event) => {
                // Safari does not focus a button that is tapped; the quick view gives the focus back to it.
                event.currentTarget.focus();
                setQuickViewOpen(true);
              }}
            >
              {copy.quickView}
            </button>
          </div>
        </div>

        <div className={styles.card}>
          <p className={styles.email}>{copy.email}</p>
          <div
            id="konu"
            className={styles.subjects}
            role="group"
            aria-label={copy.subjectGroupLabel}
          >
            {SUBJECT_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                data-k={key}
                aria-pressed={subject === key}
                onClick={() => setSubject(key)}
              >
                {copy.subjects[key]}
              </button>
            ))}
          </div>
          <label htmlFor="notum">{copy.noteLabel}</label>
          <textarea
            id="notum"
            rows={5}
            placeholder={copy.notePlaceholder}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <a className={styles.big} id="gonder" target="_blank" rel="noopener" href={mailtoHref}>
            {copy.openEmail}
          </a>
        </div>

        <details className={styles.details}>
          <summary>{copy.howMadeSummary}</summary>
          {copy.howMadeParagraphs.map((paragraph, idx) => (
            <p key={idx}>{paragraph}</p>
          ))}
        </details>
      </div>
    </footer>
  );
}
