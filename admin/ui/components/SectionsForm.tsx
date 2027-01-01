import { useState } from "react";

import { knownProjects } from "../../../content-check/known-projects.ts";
import { isLocalizedValue, isRecord, SECTION_NAMES, type PathSegment } from "../logic/content.ts";
import { reorderList } from "../logic/list.ts";
import styles from "./Layout.module.css";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface SectionsFormProps {
  site: Record<string, unknown>;
  projects: readonly unknown[];
  onChange: (path: readonly PathSegment[], next: unknown) => void;
}

/** Fixed-list editor for home sections (order + visibility) and project display orders, using human Turkish names only. */
export function SectionsForm({ site, projects, onChange }: SectionsFormProps) {
  const [dragKey, setDragKey] = useState<{ list: string; index: number } | null>(null);
  const sections = Array.isArray(site.sections) ? site.sections : [];

  const projectNameById = new Map<string, string>();
  for (const raw of projects) {
    if (!isRecord(raw) || typeof raw.id !== "string") continue;
    const name = isLocalizedValue(raw.name) ? raw.name.tr || raw.name.en : raw.id;
    projectNameById.set(raw.id, name);
  }

  const renderOrderList = (key: "quickOrder" | "skillOrder" | "slideOrder", title: string) => {
    const list = Array.isArray(site[key]) ? (site[key] as string[]) : [];
    const absent = [...projectNameById].filter(
      ([id]) => !list.includes(id) && (key !== "slideOrder" || knownProjects.some((known) => known === id)),
    );
    const move = (from: number, to: number) => {
      if (to < 0 || to >= list.length) return;
      onChange(["site", key], reorderList(list, from, to));
    };
    return (
      <div className={styles.group}>
        <h3 className={styles.groupTitle}>{title}</h3>
        <div className={styles.list}>
          {list.map((id, idx) => {
            const label = projectNameById.get(id) ?? id;
            return (
              <div
                key={id}
                className={`${styles.listItem} ${dragKey?.list === key && dragKey.index === idx ? styles.listItemDragging : ""}`}
                draggable
                onDragStart={() => {
                  setDragKey({ list: key, index: idx });
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={() => {
                  if (dragKey?.list === key && dragKey.index !== idx) move(dragKey.index, idx);
                  setDragKey(null);
                }}
                onDragEnd={() => {
                  setDragKey(null);
                }}
                onKeyDown={(e) => {
                  if (e.altKey && e.key === "ArrowUp") {
                    e.preventDefault();
                    move(idx, idx - 1);
                  } else if (e.altKey && e.key === "ArrowDown") {
                    e.preventDefault();
                    move(idx, idx + 1);
                  }
                }}
              >
                <div className={styles.listItemBar}>
                  <span className={styles.listItemTitle}>
                    {idx + 1}. {label}
                  </span>
                  <div className={styles.rowActions}>
                    <button type="button" className={styles.smallBtn} disabled={idx === 0} onClick={() => move(idx, idx - 1)}>
                      ↑ Yukarı
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === list.length - 1}
                      onClick={() => move(idx, idx + 1)}
                    >
                      ↓ Aşağı
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      aria-label={`${label}: ${title} listesinden çıkar`}
                      onClick={() => onChange(["site", key], list.filter((entry) => entry !== id))}
                    >
                      Çıkar
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {absent.length > 0 && (
          <div className={styles.rowActions}>
            <span className={styles.badgeMuted}>Bu listede yok:</span>
            {absent.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={styles.smallBtn}
                aria-label={`${label}: ${title} listesine ekle`}
                onClick={() => onChange(["site", key], [...list, id])}
              >
                + {label}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // The contact part is always the last one.
  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= sections.length - 1 || from === sections.length - 1) return;
    onChange(["site", "sections"], reorderList(sections, from, to));
  };

  return (
    <div className={styles.sectionStack}>
      <PublicRepoWarning />
      <div className={styles.group}>
        <h2 className={styles.groupTitle}>Ana sayfa bölümleri</h2>
        <p className={styles.badgeMuted}>Sırayı değiştirebilir veya bir bölümü gizleyebilirsin. Yeni bölüm eklenemez ya da silinemez; İletişim hep en sonda kalır.</p>
        <div className={styles.list}>
          {sections.map((raw, idx) => {
            const sec = isRecord(raw) ? raw : {};
            const id = typeof sec.id === "string" ? sec.id : String(idx);
            const name = SECTION_NAMES[id] ?? id;
            const visible = sec.visible !== false;
            return (
              <div
                key={id}
                className={`${styles.listItem} ${dragKey?.list === "sections" && dragKey.index === idx ? styles.listItemDragging : ""}`}
                draggable
                onDragStart={() => {
                  setDragKey({ list: "sections", index: idx });
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                }}
                onDrop={() => {
                  if (dragKey?.list === "sections" && dragKey.index !== idx) moveSection(dragKey.index, idx);
                  setDragKey(null);
                }}
                onDragEnd={() => {
                  setDragKey(null);
                }}
              >
                <div className={styles.listItemBar}>
                  <span className={styles.listItemTitle}>
                    {idx + 1}. {name}
                  </span>
                  <div className={styles.rowActions}>
                    <div className={styles.switchRow}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={visible}
                        aria-label={`${name} sitede göster`}
                        className={styles.switchBtn}
                        onClick={() => {
                          onChange(["site", "sections", idx, "visible"], !visible);
                        }}
                      >
                        <span className={styles.switchKnob} />
                      </button>
                      <span>Sitede göster</span>
                    </div>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === 0 || idx === sections.length - 1}
                      onClick={() => moveSection(idx, idx - 1)}
                    >
                      ↑ Yukarı
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx >= sections.length - 2}
                      onClick={() => moveSection(idx, idx + 1)}
                    >
                      ↓ Aşağı
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {renderOrderList("quickOrder", "Hızlı bakış sırası")}
      {renderOrderList("skillOrder", "Yeteneklerdeki proje sırası")}
      {renderOrderList("slideOrder", "Laptop slayt sırası")}
    </div>
  );
}
