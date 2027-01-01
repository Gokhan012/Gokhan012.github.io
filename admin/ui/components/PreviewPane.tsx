import { useEffect, useRef, useState } from "react";

import type { Content } from "../../api.ts";
import { isLocalizedValue, isRecord } from "../logic/content.ts";
import styles from "./Layout.module.css";

export interface PreviewPaneProps {
  previewBase: string;
  /** The project whose page is shown: one of the site, or a draft. */
  project: unknown;
  isDraft: boolean;
  /** Part of the home page that belongs to the open form, such as "deneyim". */
  section?: string | undefined;
  content: Content;
  /** What the preview server has. Only its projects have a page. */
  previewed: Content | null;
  previewError?: string | null | undefined;
  className?: string | undefined;
}

const VIEWPORTS = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1440, height: 900 },
} as const;

/** Two buttons that stay together when the row breaks. */
function Pair<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: readonly (readonly [T, string])[];
  onChange: (value: T) => void;
}) {
  return (
    <div className={styles.pair}>
      {options.map(([option, label]) => (
        <button
          key={option}
          type="button"
          className={value === option ? styles.tabActive : undefined}
          aria-pressed={value === option}
          onClick={() => {
            onChange(option);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** Right-side live preview scaled from real 390x844 or 1440x900 dimensions, with phone/desktop, TR/EN, and Gündüz/Gece toggles. */
export function PreviewPane({
  previewBase,
  project,
  isDraft,
  section,
  content,
  previewed,
  previewError,
  className,
}: PreviewPaneProps) {
  const [device, setDevice] = useState<"phone" | "desktop">("phone");
  const [lang, setLang] = useState<"tr" | "en">("tr");
  const [night, setNight] = useState(false);
  const frameWrapRef = useRef<HTMLDivElement>(null);
  const [boxWidth, setBoxWidth] = useState(360);

  useEffect(() => {
    const el = frameWrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w && w > 0) setBoxWidth(w);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, []);

  // A hidden project has no page. A draft is shown although it is not on the site yet.
  const hidden = isRecord(project) && project.visible === false && !isDraft;
  const activeProject = isRecord(project) && !hidden ? project : null;
  const page =
    activeProject &&
    (Array.isArray(previewed?.projects) ? (previewed.projects as unknown[]) : []).find(
      (p) => isRecord(p) && p.id === activeProject.id && p.visible !== false,
    );
  const slugObj = isRecord(page) && isLocalizedValue(page.slug) ? page.slug : null;
  const projectSlug = slugObj ? slugObj[lang] || slugObj.tr : null;

  const targetPath =
    projectSlug
      ? lang === "en"
        ? `/en/projects/${projectSlug}/`
        : `/projeler/${projectSlug}/`
      : lang === "en"
        ? "/en/"
        : "/";

  const isMock = previewBase.startsWith("mock://");
  const iframeSrc = isMock ? "" : `${previewBase.replace(/\/$/, "")}${targetPath}?gece=${night ? "1" : "0"}${section && !projectSlug ? `#${section}` : ""}`;

  const vp = VIEWPORTS[device];
  const scale = Math.min(1, boxWidth / vp.width);
  const scaledHeight = Math.round(vp.height * scale);

  const site = isRecord(content.site) ? content.site : {};
  const home = isRecord(site.home) ? site.home : {};
  const homeTitle = isLocalizedValue(home.title) ? home.title[lang] || home.title.tr : "Gökhan Arda";
  const homeDesc = isLocalizedValue(home.description) ? home.description[lang] || home.description.tr : "";
  const projName =
    activeProject && isLocalizedValue(activeProject.name) ? activeProject.name[lang] || activeProject.name.tr : "";
  const projDesc =
    activeProject && isLocalizedValue(activeProject.description)
      ? activeProject.description[lang] || activeProject.description.tr
      : "";

  return (
    <aside className={className} aria-label="Canlı önizleme">
      <div className={styles.sectionStack}>
        <div className={styles.fieldHeader}>
          <h2 className={styles.groupTitle}>Canlı önizleme</h2>
          <code className={styles.badgeMuted}>{targetPath}</code>
        </div>

        <div className={styles.pairs}>
          <Pair
            value={device}
            options={[
              ["phone", "Telefon"],
              ["desktop", "Masaüstü"],
            ]}
            onChange={setDevice}
          />
          <Pair
            value={lang}
            options={[
              ["tr", "TR"],
              ["en", "EN"],
            ]}
            onChange={setLang}
          />
          <Pair
            value={night ? "night" : "day"}
            options={[
              ["day", "Gündüz"],
              ["night", "Gece"],
            ]}
            onChange={(value) => {
              setNight(value === "night");
            }}
          />
        </div>

        {hidden && (
          <p className={styles.badgeMuted}>Bu proje sitede gizli, sayfası yok. Görmek için “Sitede göster”i aç.</p>
        )}
        {previewError && (
          <p className={styles.errorBox} role="alert">
            {previewError}
          </p>
        )}

        <div
          ref={frameWrapRef}
          style={{
            width: "100%",
            height: `min(${String(scaledHeight)}px, calc(100vh - 210px))`,
            overflow: "auto",
            border: "2px solid var(--line)",
            borderRadius: 12,
            background: night ? "#10181c" : "#e6eeea",
          }}
        >
          <div
            style={{
              width: vp.width,
              height: vp.height,
              transform: `scale(${String(scale)})`,
              transformOrigin: "top left",
            }}
          >
            {isMock ? (
              <div
                style={{
                  width: "100%",
                  height: "100%",
                  padding: 28,
                  background: night ? "#10181c" : "#e6eeea",
                  color: night ? "#e9f0ee" : "#10231f",
                  display: "grid",
                  alignContent: "start",
                  gap: 16,
                }}
              >
                <p style={{ fontSize: 15, opacity: 0.8 }}>
                  Önizleme ({vp.width}×{vp.height} · {lang.toUpperCase()} · {night ? "Gece" : "Gündüz"})
                </p>
                {activeProject ? (
                  <>
                    <h3 style={{ fontSize: 42 }}>{projName || "(Başlıksız proje)"}</h3>
                    <p style={{ fontSize: 18 }}>{projDesc || "(Açıklama boş)"}</p>
                  </>
                ) : (
                  <>
                    <h3 style={{ fontSize: 46 }}>{homeTitle}</h3>
                    <p style={{ fontSize: 18 }}>{homeDesc}</p>
                  </>
                )}
              </div>
            ) : (
              // A new frame for a new page: the old one may be reloading at this moment, which would cancel the change.
              <iframe
                key={targetPath}
                title="Canlı site önizlemesi"
                src={iframeSrc}
                style={{ width: vp.width, height: vp.height, border: 0, display: "block" }}
              />
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
