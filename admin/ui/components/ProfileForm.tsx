import type { Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, pathKey, type PathSegment } from "../logic/content.ts";
import { newId, removeListItem, reorderList } from "../logic/list.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { MediaField } from "./MediaField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface ProfileFormProps {
  site: Record<string, unknown>;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;
}

/** Hand-crafted layout for Gökhan's profile with inline media pickers (no hand-typed file paths). */
export function ProfileForm({
  site,
  onChange,
  dirtyPaths,
  problems,
  onRequestDelete,
  onUndoableDelete,
}: ProfileFormProps) {
  const home = isRecord(site.home) ? site.home : {};
  const profile = isRecord(site.profile) ? site.profile : {};
  const photo = isRecord(profile.photo) ? profile.photo : { src: "", width: 0, height: 0, alt: { tr: "", en: "" } };
  const lookingFor = isRecord(profile.lookingFor) ? profile.lookingFor : { on: false, text: { tr: "", en: "" } };
  const languages = Array.isArray(profile.languages) ? profile.languages : [];
  const certificates = Array.isArray(profile.certificates) ? profile.certificates : [];
  const cv = isLocalizedValue(profile.cv) ? profile.cv : { tr: "", en: "" };

  const filterProblems = (path: readonly PathSegment[]) => {
    const k = pathKey(path);
    return problems.filter((p) => pathKey(p.path).startsWith(k));
  };

  return (
    <div className={styles.sectionStack}>
      <div className={styles.group}>
        <h2 className={styles.groupTitle}>Ana sayfa başlığı ve açıklaması</h2>
        <LocalizedField
          label="Sayfa başlığı"
          value={isLocalizedValue(home.title) ? home.title : { tr: "", en: "" }}
          onChange={(v) => {
            onChange(["site", "home", "title"], v);
          }}
          maxLength={80}
          dirty={dirtyPaths.has("site.home.title")}
          problems={filterProblems(["site", "home", "title"])}
          pathId="site.home.title"
        />
        <LocalizedField
          label="Arama motoru açıklaması"
          value={isLocalizedValue(home.description) ? home.description : { tr: "", en: "" }}
          onChange={(v) => {
            onChange(["site", "home", "description"], v);
          }}
          multiline
          maxLength={180}
          dirty={dirtyPaths.has("site.home.description")}
          problems={filterProblems(["site", "home", "description"])}
          pathId="site.home.description"
        />
      </div>

      <div className={styles.group}>
        <h2 className={styles.groupTitle}>Profil fotoğrafı, özgeçmiş ve LinkedIn</h2>
        <MediaField
          label="Profil fotoğrafı"
          kind="image"
          src={typeof photo.src === "string" ? photo.src : ""}
          alt={isLocalizedValue(photo.alt) ? photo.alt : { tr: "", en: "" }}
          dirty={dirtyPaths.has("site.profile.photo.src")}
          pathId="site.profile.photo"
          problems={filterProblems(["site", "profile", "photo"])}
          onChangeSrc={(src, file) => {
            onChange(["site", "profile", "photo"], {
              ...photo,
              src,
              width: file?.width ?? 0,
              height: file?.height ?? 0,
            });
          }}
          onChangeAlt={(alt) => {
            onChange(["site", "profile", "photo", "alt"], alt);
          }}
        />

        <div className={styles.twoCol}>
          <MediaField
            label="Türkçe özgeçmiş (PDF — isteğe bağlı)"
            kind="pdf"
            src={cv.tr}
            dirty={dirtyPaths.has("site.profile.cv.tr")}
            pathId="site.profile.cv.tr"
            onChangeSrc={(src) => {
              onChange(["site", "profile", "cv"], { ...cv, tr: src });
            }}
          />
          <MediaField
            label="İngilizce özgeçmiş (PDF — isteğe bağlı)"
            kind="pdf"
            src={cv.en}
            dirty={dirtyPaths.has("site.profile.cv.en")}
            pathId="site.profile.cv.en"
            onChangeSrc={(src) => {
              onChange(["site", "profile", "cv"], { ...cv, en: src });
            }}
          />
        </div>

        <label
          className={`${styles.field} ${dirtyPaths.has("site.profile.linkedin") ? styles.fieldDirty : ""}`}
          data-field-path="site.profile.linkedin"
        >
          <span className={styles.fieldLabel}>LinkedIn adresi</span>
          {filterProblems(["site", "profile", "linkedin"]).map((p) => (
            <p key={p.message} className={styles.problemText} role="alert">
              {p.message}
            </p>
          ))}
          <input
            type="url"
            value={typeof profile.linkedin === "string" ? profile.linkedin : ""}
            placeholder="https://www.linkedin.com/in/..."
            onChange={(e) => {
              onChange(["site", "profile", "linkedin"], e.target.value);
            }}
          />
        </label>
      </div>

      <div className={styles.group}>
        <h2 className={styles.groupTitle}>Ne arıyorum?</h2>
        <PublicRepoWarning />
        <div className={styles.switchRow} data-field-path="site.profile.lookingFor.on">
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(lookingFor.on)}
            aria-label="Sitede göster"
            className={styles.switchBtn}
            onClick={() => {
              onChange(["site", "profile", "lookingFor", "on"], !lookingFor.on);
            }}
          >
            <span className={styles.switchKnob} />
          </button>
          <span className={styles.fieldLabel}>Sitede göster</span>
        </div>
        <LocalizedField
          label="Kısa açıklama"
          value={isLocalizedValue(lookingFor.text) ? lookingFor.text : { tr: "", en: "" }}
          onChange={(v) => {
            onChange(["site", "profile", "lookingFor", "text"], v);
          }}
          multiline
          maxLength={220}
          optional
          dirty={dirtyPaths.has("site.profile.lookingFor.text")}
          problems={filterProblems(["site", "profile", "lookingFor", "text"])}
          pathId="site.profile.lookingFor.text"
        />
      </div>

      <div className={styles.group}>
        <div className={styles.fieldHeader}>
          <h2 className={styles.groupTitle}>Diller ({languages.length})</h2>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              onChange(["site", "profile", "languages"], [
                ...languages,
                { id: newId("dil"), name: { tr: "", en: "" }, level: { tr: "", en: "" } },
              ]);
            }}
          >
            + Dil ekle
          </button>
        </div>
        <div className={styles.list}>
          {languages.map((raw, idx) => {
            const item = isRecord(raw) ? raw : {};
            const name = isLocalizedValue(item.name) ? item.name : { tr: "", en: "" };
            const level = isLocalizedValue(item.level) ? item.level : { tr: "", en: "" };
            return (
              <div key={String(item.id ?? idx)} className={styles.listItem}>
                <div className={styles.listItemBar}>
                  <span className={styles.listItemTitle}>{name.tr || `Dil ${String(idx + 1)}`}</span>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === 0}
                      onClick={() => {
                        onChange(["site", "profile", "languages"], reorderList(languages, idx, idx - 1));
                      }}
                    >
                      ↑ Yukarı
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === languages.length - 1}
                      onClick={() => {
                        onChange(["site", "profile", "languages"], reorderList(languages, idx, idx + 1));
                      }}
                    >
                      ↓ Aşağı
                    </button>
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.dangerBtn}`}
                      onClick={() => {
                        const label = name.tr || `Dil ${String(idx + 1)}`;
                        onRequestDelete(`"${label}" silinsin mi?`, () => {
                          const { next, removed } = removeListItem(languages, idx);
                          onChange(["site", "profile", "languages"], next);
                          if (removed !== undefined) {
                            onUndoableDelete(`"${label}" silindi.`, ["site", "profile", "languages"], idx, removed);
                          }
                        });
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
                <LocalizedField
                  label="Dil adı"
                  value={name}
                  onChange={(v) => {
                    onChange(["site", "profile", "languages", idx, "name"], v);
                  }}
                  dirty={dirtyPaths.has(`site.profile.languages.${String(idx)}.name`)}
                  pathId={`site.profile.languages.${String(idx)}.name`}
                />
                <LocalizedField
                  label="Seviye"
                  value={level}
                  onChange={(v) => {
                    onChange(["site", "profile", "languages", idx, "level"], v);
                  }}
                  dirty={dirtyPaths.has(`site.profile.languages.${String(idx)}.level`)}
                  pathId={`site.profile.languages.${String(idx)}.level`}
                />
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.group}>
        <div className={styles.fieldHeader}>
          <h2 className={styles.groupTitle}>Sertifikalar ({certificates.length})</h2>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={() => {
              onChange(["site", "profile", "certificates"], [
                ...certificates,
                { id: newId("sert"), name: { tr: "", en: "" }, issuer: { tr: "", en: "" }, date: "", href: "", file: "" },
              ]);
            }}
          >
            + Sertifika ekle
          </button>
        </div>
        <div className={styles.list}>
          {certificates.map((raw, idx) => {
            const cert = isRecord(raw) ? raw : {};
            const name = isLocalizedValue(cert.name) ? cert.name : { tr: "", en: "" };
            const issuer = isLocalizedValue(cert.issuer) ? cert.issuer : { tr: "", en: "" };
            return (
              <div key={String(cert.id ?? idx)} className={styles.listItem} data-field-path={`site.profile.certificates.${String(idx)}`}>
                <div className={styles.listItemBar}>
                  <span className={styles.listItemTitle}>{name.tr || `Sertifika ${String(idx + 1)}`}</span>
                  <div className={styles.rowActions}>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === 0}
                      onClick={() => {
                        onChange(["site", "profile", "certificates"], reorderList(certificates, idx, idx - 1));
                      }}
                    >
                      ↑ Yukarı
                    </button>
                    <button
                      type="button"
                      className={styles.smallBtn}
                      disabled={idx === certificates.length - 1}
                      onClick={() => {
                        onChange(["site", "profile", "certificates"], reorderList(certificates, idx, idx + 1));
                      }}
                    >
                      ↓ Aşağı
                    </button>
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.dangerBtn}`}
                      onClick={() => {
                        const label = name.tr || `Sertifika ${String(idx + 1)}`;
                        onRequestDelete(`"${label}" silinsin mi?`, () => {
                          const { next, removed } = removeListItem(certificates, idx);
                          onChange(["site", "profile", "certificates"], next);
                          if (removed !== undefined) {
                            onUndoableDelete(`"${label}" silindi.`, ["site", "profile", "certificates"], idx, removed);
                          }
                        });
                      }}
                    >
                      Sil
                    </button>
                  </div>
                </div>
                <LocalizedField
                  label="Sertifika adı"
                  value={name}
                  onChange={(v) => {
                    onChange(["site", "profile", "certificates", idx, "name"], v);
                  }}
                  dirty={dirtyPaths.has(`site.profile.certificates.${String(idx)}.name`)}
                  pathId={`site.profile.certificates.${String(idx)}.name`}
                />
                <LocalizedField
                  label="Veren kurum"
                  value={issuer}
                  onChange={(v) => {
                    onChange(["site", "profile", "certificates", idx, "issuer"], v);
                  }}
                  dirty={dirtyPaths.has(`site.profile.certificates.${String(idx)}.issuer`)}
                  pathId={`site.profile.certificates.${String(idx)}.issuer`}
                />
                <div className={styles.twoCol}>
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Tarih (YYYY veya YYYY-AA)</span>
                    <input
                      type="text"
                      value={typeof cert.date === "string" ? cert.date : ""}
                      placeholder="2025-05"
                      onChange={(e) => {
                        onChange(["site", "profile", "certificates", idx, "date"], e.target.value);
                      }}
                    />
                  </label>
                  <label className={styles.field}>
                    <span className={styles.fieldLabel}>Doğrulama bağlantısı (isteğe bağlı)</span>
                    <input
                      type="url"
                      value={typeof cert.href === "string" ? cert.href : ""}
                      placeholder="https://..."
                      onChange={(e) => {
                        onChange(["site", "profile", "certificates", idx, "href"], e.target.value);
                      }}
                    />
                  </label>
                </div>
                {filterProblems(["site", "profile", "certificates", idx])
                  .filter((p) => ["date", "href", "file"].includes(String(p.path[4])))
                  .map((p) => (
                    <p key={p.message + String(p.path[4])} className={styles.problemText} role="alert">
                      {p.message}
                    </p>
                  ))}
                <MediaField
                  label="Sertifika dosyası (PDF — isteğe bağlı)"
                  kind="pdf"
                  src={typeof cert.file === "string" ? cert.file : ""}
                  onChangeSrc={(src) => {
                    onChange(["site", "profile", "certificates", idx, "file"], src);
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
