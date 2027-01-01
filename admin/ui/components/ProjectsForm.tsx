import { useState } from "react";

import type { Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, type PathSegment } from "../logic/content.ts";
import { reorderList } from "../logic/list.ts";
import { emptyEntry, type JsonSchema } from "../logic/schema.ts";
import styles from "./Layout.module.css";
import { ProjectEntry } from "./ProjectEntry.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface ProjectsFormProps {
  projects: readonly unknown[];
  projectSchema: JsonSchema;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  /** Takes the project out of the lists that name it, too. */
  onRemove: (index: number, title: string) => void;
  onStartDraftProject: () => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;
}

/** The projects as tabs in the order of the site, and all fields of the chosen one. */
export function ProjectsForm({
  projects,
  projectSchema,
  selectedIndex,
  onSelectIndex,
  onChange,
  onRemove,
  onStartDraftProject,
  dirtyPaths,
  problems,
  onRequestDelete,
  onUndoableDelete,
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
              const blank = emptyEntry(projectSchema, "proje");
              const next = [...projects, blank];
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
            <span className={styles.listItemTitle}>{projectTitle(active, safeIndex)}</span>
            <div className={styles.rowActions}>
              <button
                type="button"
                className={styles.smallBtn}
                disabled={safeIndex === 0}
                onClick={() => move(safeIndex, safeIndex - 1)}
              >
                ← Sola taşı
              </button>
              <button
                type="button"
                className={styles.smallBtn}
                disabled={safeIndex === projects.length - 1}
                onClick={() => move(safeIndex, safeIndex + 1)}
              >
                Sağa taşı →
              </button>
              <button
                type="button"
                className={`${styles.smallBtn} ${styles.dangerBtn}`}
                onClick={() => {
                  const title = projectTitle(active, safeIndex);
                  onRequestDelete(`"${title}" projesi silinsin mi?`, () => {
                    onRemove(safeIndex, title);
                  });
                }}
              >
                Projeyi sil
              </button>
            </div>
          </div>

          <ProjectEntry
            rootPath={["projects", safeIndex]}
            schema={projectSchema}
            value={active}
            onChange={onChange}
            dirtyPaths={dirtyPaths}
            problems={problems}
            onRequestDelete={onRequestDelete}
            onUndoableDelete={onUndoableDelete}
          />
        </div>
      )}
    </div>
  );
}
