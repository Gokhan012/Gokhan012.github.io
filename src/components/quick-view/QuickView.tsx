import { useEffect, useRef } from "react";

import { quickViewProjects } from "../../content/projects";
import { useSite } from "../../shell/site";
import styles from "./QuickView.module.css";

/** All information on one page, in a full screen dialog. */
export function QuickView() {
  const { text, pick, quickViewOpen, setQuickViewOpen } = useSite();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const invokerRef = useRef<HTMLElement | null>(null);

  // Open automatically when the address carries #ozet, and react to hash changes.
  useEffect(() => {
    const syncHash = () => {
      if (window.location.hash === "#ozet") {
        setQuickViewOpen(true);
      }
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [setQuickViewOpen]);

  // Synchronize native <dialog> modal state with site context.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (quickViewOpen && !dialog.open) {
      invokerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      dialog.scrollTop = 0;
    } else if (!quickViewOpen && dialog.open) {
      dialog.close();
    }
  }, [quickViewOpen]);

  const handleClose = () => {
    setQuickViewOpen(false);
    const invoker = invokerRef.current;
    invokerRef.current = null;
    if (invoker && document.activeElement === document.body) {
      invoker.focus();
    }
  };

  const quick = text.portfolio.quickView;
  const contact = text.portfolio.contact;

  return (
    <dialog id="ozet" ref={dialogRef} className={styles.dialog} aria-labelledby="ozb" onClose={handleClose}>
      <button
        type="button"
        id="ozx"
        className={styles.close}
        aria-label={quick.close}
        onClick={() => dialogRef.current?.close()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
      <div className={styles.inner}>
        <h2 id="ozb">{quick.name}</h2>
        <p className={styles.bio}>{quick.bio}</p>
        <div className={styles.actions}>
          <a
            className={styles.big}
            href={`mailto:${contact.email}`}
            target="_blank"
            rel="noopener"
          >
            {contact.email}
          </a>
          <a className={styles.alt} href={contact.githubHref} target="_blank" rel="noopener">
            {contact.githubLabel}
          </a>
        </div>
        <h3>{quick.projectsTitle}</h3>
        <dl>
          {quickViewProjects.map((project) => (
            <div key={project.id}>
              <dt>
                {project.link ? (
                  <a href={project.link.href} target="_blank" rel="noopener">
                    {pick(project.name)}
                  </a>
                ) : (
                  pick(project.name)
                )}
              </dt>
              <dd>{pick(project.quick.description)}</dd>
              <dd className={styles.tools}>{pick(project.quick.tools)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
}
