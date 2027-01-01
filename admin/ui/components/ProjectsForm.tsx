import { useState } from "react";

import type { Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, pathKey, type PathSegment } from "../logic/content.ts";
import { removeListItem, reorderList } from "../logic/list.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface ProjectsFormProps {
  projects: readonly unknown[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  onStartDraftProject: () => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, undo: () => void) => void;
  onOpenMedia: () => void;
}

function makeBlankProject() {
  const id = `proje-${String(Date.now()).slice(-5)}`;
  return {
    id,
    visible: true,
    slug: { tr: id, en: id },
    name: { tr: "Yeni Proje", en: "" },
    summary: { tr: "", en: "" },
    role: { tr: "", en: "" },
    team: { tr: "", en: "" },
    start: "",
    end: "",
    points: [],
    links: [],
    chapters: [],
    screenshots: [],
    video: { src: "", poster: "", alt: { tr: "", en: "" } },
  };
}

/** Hand-crafted Projects manager with draft-first creation, reordering, visibility switch, and per-project editor. */
export function ProjectsForm({
  projects,
  selectedIndex,
  onSelectIndex,
  onChange,
  onStartDraftProject,
  dirtyPaths,
  problems,
  onRequestDelete,
  onUndoableDelete,
  onOpenMedia,
}: ProjectsFormProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const safeIndex = Math.min(Math.max(0, selectedIndex), Math.max(0, projects.length - 1));
  const rawActive = projects[safeIndex];
  const active = isRecord(rawActive) ? rawActive : null;

  const move = (from: number, to: number) => {
    if (to < 0 || to >= projects.length) return;
    onChange(["projects"], reorderList(projects, from, to));
    if (from === safeIndex) onSelectIndex(to);
  };

  const projectTitle = (raw: unknown, idx: number) => {
    if (isRecord(raw) && isLocalizedValue(raw.name) && (raw.name.tr || raw.name.en)) {
      return raw.name.tr || raw.name.en;
    }
    return `Proje ${String(idx + 1)}`;
  };

  const filterProblems = (path: readonly PathSegment[]) => {
    const k = pathKey(path);
    return problems.filter((p) => pathKey(p.path).startsWith(k));
  };

  return (
    <div className={styles.sectionStack}>
      <PublicRepoWarning />

      <div className={styles.fieldHeader}>
        <h2 className={styles.groupTitle}>Projeler ({projects.length})</h2>
        <div className={styles.rowActions}>
          <button type="button" className={styles.primaryBtn} onClick={onStartDraftProject}>
            + Taslak olarak başla (önerilen)
          </button>
          <button
            type="button"
            onClick={() => {
              const next = [...projects, makeBlankProject()];
              onChange(["projects"], next);
              onSelectIndex(next.length - 1);
            }}
          >
            + Doğrudan siteye ekle
          </button>
        </div>
      </div>

      <div className={styles.tabs} role="tablist" aria-label="Proje listesi">
        {projects.map((p, idx) => {
          const title = projectTitle(p, idx);
          const visible = isRecord(p) ? p.visible !== false : true;
          return (
            <div
              key={isRecord(p) ? String(p.id ?? idx) : idx}
              draggable
              onDragStart={() => {
                setDragIndex(idx);
              }}
              onDragOver={(e) => {
                e.preventDefault();
              }}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) move(dragIndex, idx);
                setDragIndex(null);
              }}
              onDragEnd={() => {
                setDragIndex(null);
              }}
              className={styles.rowActions}
            >
              <button
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                className={idx === safeIndex ? styles.tabActive : undefined}
                onClick={() => {
                  onSelectIndex(idx);
                }}
              >
                {idx + 1}. {title} {!visible ? "(Gizli)" : ""}
              </button>
            </div>
          );
        })}
      </div>

      {active && (
        <div className={styles.listItem}>
          <div className={styles.listItemBar}>
            <div className={styles.switchRow}>
              <button
                type="button"
                role="switch"
                aria-checked={active.visible !== false}
                aria-label="Sitede göster"
                className={styles.switchBtn}
                onClick={() => {
                  onChange(["projects", safeIndex, "visible"], active.visible === false);
                }}
              >
                <span className={styles.switchKnob} />
              </button>
              <span className={styles.fieldLabel}>Sitede göster</span>
            </div>
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.smallBtn}
                disabled={safeIndex === 0}
                onClick={() => {
                  move(safeIndex, safeIndex - 1);
                }}
              >
                ← Sola taşı
              </button>
              <button
                type="button"
                className={styles.smallBtn}
                disabled={safeIndex === projects.length - 1}
                onClick={() => {
                  move(safeIndex, safeIndex + 1);
                }}
              >
                Sağa taşı →
              </button>
              <button
                type="button"
                className={`${styles.smallBtn} ${styles.dangerBtn}`}
                onClick={() => {
                  const title = projectTitle(active, safeIndex);
                  onRequestDelete(`"${title}" projesi silinsin mi?`, () => {
                    const snapshot = [...projects];
                    const { next } = removeListItem(projects, safeIndex);
                    onChange(["projects"], next);
                    onSelectIndex(Math.max(0, safeIndex - 1));
                    onUndoableDelete(`"${title}" silindi.`, () => {
                      onChange(["projects"], snapshot);
                    });
                  });
                }}
              >
                Projeyi sil
              </button>
            </div>
          </div>

          <LocalizedField
            label="Proje adı"
            value={isLocalizedValue(active.name) ? active.name : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "name"], v);
            }}
            maxLength={60}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.name`)}
            problems={filterProblems(["projects", safeIndex, "name"])}
            pathId={`projects.${String(safeIndex)}.name`}
          />

          <LocalizedField
            label="Sayfa adresi (slug)"
            value={isLocalizedValue(active.slug) ? active.slug : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "slug"], v);
            }}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slug`)}
            problems={filterProblems(["projects", safeIndex, "slug"])}
            pathId={`projects.${String(safeIndex)}.slug`}
          />

          <LocalizedField
            label="Kısa özet"
            value={isLocalizedValue(active.summary) ? active.summary : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "summary"], v);
            }}
            multiline
            maxLength={160}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.summary`)}
            problems={filterProblems(["projects", safeIndex, "summary"])}
            pathId={`projects.${String(safeIndex)}.summary`}
          />

          <LocalizedField
            label="Rolüm (isteğe bağlı)"
            value={isLocalizedValue(active.role) ? active.role : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "role"], v);
            }}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.role`)}
          />

          <LocalizedField
            label="Ekip (isteğe bağlı)"
            value={isLocalizedValue(active.team) ? active.team : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "team"], v);
            }}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.team`)}
          />

          <div className={styles.twoCol}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Başlangıç (YYYY veya YYYY-AA)</span>
              <input
                type="text"
                value={typeof active.start === "string" ? active.start : ""}
                placeholder="2025-09"
                onChange={(e) => {
                  onChange(["projects", safeIndex, "start"], e.target.value);
                }}
              />
            </label>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>Bitiş (boş ise devam ediyor)</span>
              <input
                type="text"
                value={typeof active.end === "string" ? active.end : ""}
                placeholder="2026-06"
                onChange={(e) => {
                  onChange(["projects", safeIndex, "end"], e.target.value);
                }}
              />
            </label>
          </div>

          <div className={styles.group}>
            <div className={styles.fieldHeader}>
              <h3 className={styles.groupTitle}>Bölümler</h3>
              <button
                type="button"
                onClick={() => {
                  const chapters = Array.isArray(active.chapters) ? active.chapters : [];
                  onChange(["projects", safeIndex, "chapters"], [
                    ...chapters,
                    { id: `ch-${String(Date.now())}`, title: { tr: "", en: "" }, text: { tr: "", en: "" } },
                  ]);
                }}
              >
                + Bölüm ekle
              </button>
            </div>
            {(Array.isArray(active.chapters) ? active.chapters : []).map((rawCh, cIdx) => {
              const ch = isRecord(rawCh) ? rawCh : {};
              return (
                <div key={String(ch.id ?? cIdx)} className={styles.listItem}>
                  <LocalizedField
                    label={`Bölüm ${String(cIdx + 1)} başlığı`}
                    value={isLocalizedValue(ch.title) ? ch.title : { tr: "", en: "" }}
                    onChange={(v) => {
                      onChange(["projects", safeIndex, "chapters", cIdx, "title"], v);
                    }}
                    dirty={dirtyPaths.has(`projects.${String(safeIndex)}.chapters.${String(cIdx)}.title`)}
                  />
                  <LocalizedField
                    label={`Bölüm ${String(cIdx + 1)} metni`}
                    value={isLocalizedValue(ch.text) ? ch.text : { tr: "", en: "" }}
                    onChange={(v) => {
                      onChange(["projects", safeIndex, "chapters", cIdx, "text"], v);
                    }}
                    multiline
                    dirty={dirtyPaths.has(`projects.${String(safeIndex)}.chapters.${String(cIdx)}.text`)}
                  />
                </div>
              );
            })}
          </div>

          <div className={styles.group}>
            <div className={styles.fieldHeader}>
              <h3 className={styles.groupTitle}>Ekran görüntüleri ve video</h3>
              <button type="button" onClick={onOpenMedia}>
                Dosya yükle / yönet
              </button>
            </div>
            {(Array.isArray(active.screenshots) ? active.screenshots : []).map((rawShot, sIdx) => {
              const shot = isRecord(rawShot) ? rawShot : {};
              return (
                <div key={String(shot.src ?? sIdx)} className={styles.listItem}>
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Görsel adresi</span>
                    <input
                      type="text"
                      value={typeof shot.src === "string" ? shot.src : ""}
                      onChange={(e) => {
                        onChange(["projects", safeIndex, "screenshots", sIdx, "src"], e.target.value);
                      }}
                    />
                  </label>
                  <LocalizedField
                    label="Alternatif metin (alt)"
                    value={isLocalizedValue(shot.alt) ? shot.alt : { tr: "", en: "" }}
                    onChange={(v) => {
                      onChange(["projects", safeIndex, "screenshots", sIdx, "alt"], v);
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
