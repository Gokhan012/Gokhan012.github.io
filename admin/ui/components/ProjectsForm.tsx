import { useState } from "react";

import type { MediaFile, Problem } from "../../api.ts";
import type { UploadOptions } from "../client.ts";
import { isLocalizedValue, isRecord, pathKey, type PathSegment } from "../logic/content.ts";
import { newId, removeListItem, reorderList } from "../logic/list.ts";
import { emptyEntry, slugifyTurkish, type JsonSchema } from "../logic/schema.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { MediaField } from "./MediaField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface ProjectsFormProps {
  projects: readonly unknown[];
  projectSchema: JsonSchema;
  slideOrder: readonly string[];
  media: readonly MediaFile[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  onUpload: (file: File, options: UploadOptions) => Promise<{ file: MediaFile; removed: string }>;
  onStartDraftProject: () => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;
}

/** Hand-crafted Projects manager with schema-driven entry creation, slug suggestion, reordering, inline media picker, and laptop slide guard. */
export function ProjectsForm({
  projects,
  projectSchema,
  slideOrder,
  media,
  selectedIndex,
  onSelectIndex,
  onChange,
  onUpload,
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

  const filterProblems = (path: readonly PathSegment[]) => {
    const k = pathKey(path);
    return problems.filter((p) => pathKey(p.path).startsWith(k));
  };

  const screenshots = active && Array.isArray(active.screenshots) ? active.screenshots : [];
  const video = active && isRecord(active.video) ? active.video : { src: "", poster: "", alt: { tr: "", en: "" } };
  const activeId = active && typeof active.id === "string" ? active.id : "";
  const canHaveLaptopSlide = activeId !== "" && slideOrder.includes(activeId);
  const slideObj = active && isRecord(active.slide) ? active.slide : null;
  const updateSlideField = (key: "title" | "summary" | "tools" | "about" | "allTools", value: { tr: string; en: string }) => {
    const base = slideObj ?? {
      title: { tr: "", en: "" },
      summary: { tr: "", en: "" },
      tools: { tr: "", en: "" },
      about: { tr: "", en: "" },
      allTools: { tr: "", en: "" },
    };
    onChange(["projects", safeIndex, "slide"], { ...base, [key]: value });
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
                    const { next, removed } = removeListItem(projects, safeIndex);
                    onChange(["projects"], next);
                    onSelectIndex(Math.max(0, safeIndex - 1));
                    if (removed !== undefined) {
                      onUndoableDelete(`"${title}" silindi.`, ["projects"], safeIndex, removed);
                    }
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
            onChange={(nextName) => {
              const prevName = isLocalizedValue(active.name) ? active.name : { tr: "", en: "" };
              const prevSlug = isLocalizedValue(active.slug) ? active.slug : { tr: "", en: "" };
              const prevSuggested = slugifyTurkish(prevName.tr);
              const nextSuggested = slugifyTurkish(nextName.tr);
              const nextSlug = { ...prevSlug };
              if (nextSuggested && (prevSlug.tr === "" || prevSlug.tr === prevSuggested || prevSlug.tr === activeId)) {
                nextSlug.tr = nextSuggested;
              }
              if (nextSuggested && (prevSlug.en === "" || prevSlug.en === prevSuggested || prevSlug.en === activeId)) {
                nextSlug.en = nextSuggested;
              }
              onChange(["projects", safeIndex], { ...active, name: nextName, slug: nextSlug });
            }}
            maxLength={60}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.name`)}
            problems={filterProblems(["projects", safeIndex, "name"])}
            pathId={`projects.${String(safeIndex)}.name`}
          />

          <LocalizedField
            label="Sayfa adresi"
            value={isLocalizedValue(active.slug) ? active.slug : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "slug"], v);
            }}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slug`)}
            problems={filterProblems(["projects", safeIndex, "slug"])}
            pathId={`projects.${String(safeIndex)}.slug`}
          />

          <LocalizedField
            label="Açıklama"
            value={isLocalizedValue(active.description) ? active.description : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "description"], v);
            }}
            multiline
            maxLength={260}
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.description`)}
            problems={filterProblems(["projects", safeIndex, "description"])}
            pathId={`projects.${String(safeIndex)}.description`}
          />

          <LocalizedField
            label="Rolüm"
            value={isLocalizedValue(active.role) ? active.role : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "role"], v);
            }}
            optional
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.role`)}
            pathId={`projects.${String(safeIndex)}.role`}
          />

          <LocalizedField
            label="Ekip"
            value={isLocalizedValue(active.team) ? active.team : { tr: "", en: "" }}
            onChange={(v) => {
              onChange(["projects", safeIndex, "team"], v);
            }}
            optional
            dirty={dirtyPaths.has(`projects.${String(safeIndex)}.team`)}
            pathId={`projects.${String(safeIndex)}.team`}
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
                    { id: newId("bolum"), title: { tr: "", en: "" }, text: { tr: "", en: "" } },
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
                    pathId={`projects.${String(safeIndex)}.chapters.${String(cIdx)}.title`}
                  />
                  <LocalizedField
                    label={`Bölüm ${String(cIdx + 1)} metni`}
                    value={isLocalizedValue(ch.text) ? ch.text : { tr: "", en: "" }}
                    onChange={(v) => {
                      onChange(["projects", safeIndex, "chapters", cIdx, "text"], v);
                    }}
                    multiline
                    dirty={dirtyPaths.has(`projects.${String(safeIndex)}.chapters.${String(cIdx)}.text`)}
                    pathId={`projects.${String(safeIndex)}.chapters.${String(cIdx)}.text`}
                  />
                </div>
              );
            })}
          </div>

          <div className={styles.group}>
            <div className={styles.fieldHeader}>
              <h3 className={styles.groupTitle}>Ekran görüntüleri ({screenshots.length})</h3>
              <button
                type="button"
                onClick={() => {
                  onChange(["projects", safeIndex, "screenshots"], [
                    ...screenshots,
                    { id: newId("ekran"), src: "", width: 1200, height: 750, alt: { tr: "", en: "" } },
                  ]);
                }}
              >
                + Ekran görüntüsü ekle
              </button>
            </div>
            <div className={styles.list}>
              {screenshots.map((rawShot, sIdx) => {
                const shot = isRecord(rawShot) ? rawShot : {};
                return (
                  <div key={String(shot.id ?? sIdx)} className={styles.listItem}>
                    <div className={styles.listItemBar}>
                      <span className={styles.listItemTitle}>Ekran görüntüsü {sIdx + 1}</span>
                      <div className={styles.rowActions}>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          disabled={sIdx === 0}
                          onClick={() => {
                            onChange(["projects", safeIndex, "screenshots"], reorderList(screenshots, sIdx, sIdx - 1));
                          }}
                        >
                          ↑ Yukarı
                        </button>
                        <button
                          type="button"
                          className={styles.smallBtn}
                          disabled={sIdx === screenshots.length - 1}
                          onClick={() => {
                            onChange(["projects", safeIndex, "screenshots"], reorderList(screenshots, sIdx, sIdx + 1));
                          }}
                        >
                          ↓ Aşağı
                        </button>
                        <button
                          type="button"
                          className={`${styles.smallBtn} ${styles.dangerBtn}`}
                          onClick={() => {
                            onRequestDelete(`Ekran görüntüsü ${String(sIdx + 1)} silinsin mi?`, () => {
                              const { next, removed } = removeListItem(screenshots, sIdx);
                              onChange(["projects", safeIndex, "screenshots"], next);
                              if (removed !== undefined) {
                                onUndoableDelete(
                                  `Ekran görüntüsü ${String(sIdx + 1)} silindi.`,
                                  ["projects", safeIndex, "screenshots"],
                                  sIdx,
                                  removed,
                                );
                              }
                            });
                          }}
                        >
                          Sil
                        </button>
                      </div>
                    </div>
                    <MediaField
                      label="Görsel"
                      kind="image"
                      src={typeof shot.src === "string" ? shot.src : ""}
                      alt={isLocalizedValue(shot.alt) ? shot.alt : { tr: "", en: "" }}
                      media={media}
                      onUpload={onUpload}
                      onChangeSrc={(src, file) => {
                        onChange(["projects", safeIndex, "screenshots", sIdx], {
                          ...shot,
                          src,
                          width: file?.width ?? (typeof shot.width === "number" ? shot.width : 1200),
                          height: file?.height ?? (typeof shot.height === "number" ? shot.height : 750),
                        });
                      }}
                      onChangeAlt={(alt) => {
                        onChange(["projects", safeIndex, "screenshots", sIdx, "alt"], alt);
                      }}
                    />
                  </div>
                );
              })}
            </div>

            <h3 className={styles.groupTitle}>Video (isteğe bağlı)</h3>
            <MediaField
              label="Video dosyası"
              kind="video"
              src={typeof video.src === "string" ? video.src : ""}
              alt={isLocalizedValue(video.alt) ? video.alt : { tr: "", en: "" }}
              media={media}
              onUpload={onUpload}
              onChangeSrc={(src) => {
                onChange(["projects", safeIndex, "video", "src"], src);
              }}
              onChangeAlt={(alt) => {
                onChange(["projects", safeIndex, "video", "alt"], alt);
              }}
            />
            <MediaField
              label="Video kapak görseli"
              kind="image"
              src={typeof video.poster === "string" ? video.poster : ""}
              media={media}
              onUpload={onUpload}
              onChangeSrc={(src) => {
                onChange(["projects", safeIndex, "video", "poster"], src);
              }}
            />
          </div>

          <div className={styles.group}>
            <h3 className={styles.groupTitle}>Dizüstü slaytı</h3>
            {canHaveLaptopSlide ? (
              <div className={styles.sectionStack}>
                <LocalizedField
                  label="Slayt başlığı"
                  value={slideObj && isLocalizedValue(slideObj.title) ? slideObj.title : { tr: "", en: "" }}
                  onChange={(v) => {
                    updateSlideField("title", v);
                  }}
                  maxLength={29}
                  optional
                  dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slide.title`)}
                  pathId={`projects.${String(safeIndex)}.slide.title`}
                />
                <LocalizedField
                  label="Slayt özeti"
                  value={slideObj && isLocalizedValue(slideObj.summary) ? slideObj.summary : { tr: "", en: "" }}
                  onChange={(v) => {
                    updateSlideField("summary", v);
                  }}
                  maxLength={49}
                  optional
                  dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slide.summary`)}
                  pathId={`projects.${String(safeIndex)}.slide.summary`}
                />
                <LocalizedField
                  label="Slayt araçları"
                  value={slideObj && isLocalizedValue(slideObj.tools) ? slideObj.tools : { tr: "", en: "" }}
                  onChange={(v) => {
                    updateSlideField("tools", v);
                  }}
                  maxLength={31}
                  optional
                  dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slide.tools`)}
                  pathId={`projects.${String(safeIndex)}.slide.tools`}
                />
                <LocalizedField
                  label="Slayt hakkında"
                  value={slideObj && isLocalizedValue(slideObj.about) ? slideObj.about : { tr: "", en: "" }}
                  onChange={(v) => {
                    updateSlideField("about", v);
                  }}
                  multiline
                  maxLength={133}
                  optional
                  dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slide.about`)}
                  pathId={`projects.${String(safeIndex)}.slide.about`}
                />
                <LocalizedField
                  label="Tüm araçlar"
                  value={slideObj && isLocalizedValue(slideObj.allTools) ? slideObj.allTools : { tr: "", en: "" }}
                  onChange={(v) => {
                    updateSlideField("allTools", v);
                  }}
                  maxLength={52}
                  optional
                  dirty={dirtyPaths.has(`projects.${String(safeIndex)}.slide.allTools`)}
                  pathId={`projects.${String(safeIndex)}.slide.allTools`}
                />
              </div>
            ) : (
              <p className={styles.badgeMuted}>
                Dizüstü slaytı yalnızca mevcut sekiz proje için desteklenir; bu proje için laptop ekranı slaytı
                eklenemez.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
