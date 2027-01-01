import { useState } from "react";

import type { Content } from "../../api.ts";
import { isLocalizedValue, isRecord, type MenuId } from "../logic/content.ts";
import styles from "./Layout.module.css";

export interface PreviewPaneProps {
  previewBase: string;
  activeMenu: MenuId;
  selectedProjectIndex: number;
  content: Content;
  className?: string | undefined;
}

/** Right-side live preview with phone/desktop, TR/EN, and day/night toggles. */
export function PreviewPane({
  previewBase,
  activeMenu,
  selectedProjectIndex,
  content,
  className,
}: PreviewPaneProps) {
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [lang, setLang] = useState<"tr" | "en">("tr");
  const [night, setNight] = useState(false);

  const projects = Array.isArray(content.projects) ? content.projects : [];
  const activeProject = activeMenu === "projects" && isRecord(projects[selectedProjectIndex]) ? projects[selectedProjectIndex] : null;
  const slugObj = activeProject && isLocalizedValue(activeProject.slug) ? activeProject.slug : null;
  const projectSlug = slugObj ? slugObj[lang] || slugObj.tr : null;

  const targetPath =
    activeMenu === "projects" && projectSlug
      ? lang === "en"
        ? `/en/projects/${projectSlug}/`
        : `/projeler/${projectSlug}/`
      : lang === "en"
        ? "/en/"
        : "/";

  const isMock = previewBase.startsWith("mock://");
  const iframeSrc = isMock ? "" : `${previewBase.replace(/\/$/, "")}${targetPath}?gece=${night ? "1" : "0"}`;

  const site = isRecord(content.site) ? content.site : {};
  const home = isRecord(site.home) ? site.home : {};
  const homeTitle = isLocalizedValue(home.title) ? home.title[lang] || home.title.tr : "Gökhan Arda";
  const homeDesc = isLocalizedValue(home.description) ? home.description[lang] || home.description.tr : "";
  const projName = activeProject && isLocalizedValue(activeProject.name) ? activeProject.name[lang] || activeProject.name.tr : "";
  const projSummary =
    activeProject && isLocalizedValue(activeProject.summary) ? activeProject.summary[lang] || activeProject.summary.tr : "";

  return (
    <aside className={className} aria-label="Canlı önizleme">
      <div className={styles.sectionStack}>
        <div className={styles.fieldHeader}>
          <h2 className={styles.groupTitle}>Canlı önizleme</h2>
          <code className={styles.badgeMuted}>{targetPath}</code>
        </div>

        <div className={styles.rowActions}>
          <button
            type="button"
            className={`${styles.smallBtn} ${device === "phone" ? styles.tabActive : ""}`}
            aria-pressed={device === "phone"}
            onClick={() => {
              setDevice("phone");
            }}
          >
            Telefon
          </button>
          <button
            type="button"
            className={`${styles.smallBtn} ${device === "desktop" ? styles.tabActive : ""}`}
            aria-pressed={device === "desktop"}
            onClick={() => {
              setDevice("desktop");
            }}
          >
            Masaüstü
          </button>
          <button
            type="button"
            className={`${styles.smallBtn} ${lang === "tr" ? styles.tabActive : ""}`}
            aria-pressed={lang === "tr"}
            onClick={() => {
              setLang("tr");
            }}
          >
            TR
          </button>
          <button
            type="button"
            className={`${styles.smallBtn} ${lang === "en" ? styles.tabActive : ""}`}
            aria-pressed={lang === "en"}
            onClick={() => {
              setLang("en");
            }}
          >
            EN
          </button>
          <button
            type="button"
            className={`${styles.smallBtn} ${night ? styles.tabActive : ""}`}
            aria-pressed={night}
            onClick={() => {
              setNight((n) => !n);
            }}
          >
            {night ? "Gece" : "Gündüz"}
          </button>
        </div>

        {isMock ? (
          <div
            style={{
              width: device === "phone" ? "min(360px, 100%)" : "100%",
              minHeight: 460,
              margin: "0 auto",
              padding: 20,
              borderRadius: 14,
              border: "2px solid var(--line)",
              background: night ? "#10181c" : "#e6eeea",
              color: night ? "#e9f0ee" : "#10231f",
              display: "grid",
              alignContent: "start",
              gap: 14,
            }}
          >
            <p style={{ fontSize: 13, opacity: 0.8 }}>
              Önizleme ({device === "phone" ? "390 px" : "Masaüstü"} · {lang.toUpperCase()} · {night ? "Gece" : "Gündüz"})
            </p>
            {activeProject ? (
              <>
                <h3 style={{ fontSize: 32 }}>{projName || "(Başlıksız proje)"}</h3>
                <p>{projSummary || "(Özet boş)"}</p>
              </>
            ) : (
              <>
                <h3 style={{ fontSize: 34 }}>{homeTitle}</h3>
                <p>{homeDesc}</p>
              </>
            )}
          </div>
        ) : (
          <iframe
            title="Canlı site önizlemesi"
            src={iframeSrc}
            style={{
              width: device === "phone" ? "min(390px, 100%)" : "100%",
              height: 620,
              margin: "0 auto",
              display: "block",
              border: "2px solid var(--line)",
              borderRadius: 12,
              background: "#fff",
            }}
          />
        )}
      </div>
    </aside>
  );
}
