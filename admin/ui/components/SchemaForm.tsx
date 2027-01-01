import { useState, type ReactNode } from "react";

import type { MediaFile, Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, pathKey, type PathSegment } from "../logic/content.ts";
import { nameOf } from "../logic/labels.ts";
import { removeListItem, reorderList } from "../logic/list.ts";
import { emptyEntry, schemaToField, type FieldDescriptor, type JsonSchema } from "../logic/schema.ts";
import { useFormTools } from "./context.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { MediaField, type MediaFieldProps } from "./MediaField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

type Undoable = (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;

export interface SchemaFormProps {
  rootPath: readonly PathSegment[];
  schema: JsonSchema;
  value: unknown;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: Undoable;
  /** Files go to the drafts folder, which git ignores. */
  draft?: boolean;
  /** Optional parts of the data that this entry cannot have. */
  without?: readonly string[];
}

const NONE = { tr: "", en: "" };
const MEDIA: Record<string, MediaFieldProps["kind"]> = { src: "image", poster: "image", file: "pdf" };

function summarizeItem(item: unknown, index: number): string {
  if (typeof item === "string") return item || `Öğe ${String(index + 1)}`;
  if (isLocalizedValue(item)) return item.tr || item.en || `Öğe ${String(index + 1)}`;
  if (isRecord(item)) {
    for (const k of ["name", "title", "question", "label", "text", "alt"]) {
      const v = item[k];
      const text = isLocalizedValue(v) ? v.tr || v.en : typeof v === "string" ? v : "";
      if (text) return text.length > 60 ? `${text.slice(0, 60)}…` : text;
    }
  }
  return `Öğe ${String(index + 1)}`;
}

/** Shows every field of the schema. Nothing that can be edited may be missing here: a test walks through all of it. */
export function SchemaForm({ rootPath, schema, value, draft = false, without = [], ...rest }: SchemaFormProps) {
  const rootField = schemaToField(schema, String(rootPath[rootPath.length - 1] ?? ""));
  const hasVisibleSwitch =
    rootField.kind === "array" && rootField.item?.kind === "object" && Boolean(rootField.item.properties?.visible);

  return (
    <div className={styles.sectionStack}>
      {hasVisibleSwitch && <PublicRepoWarning />}
      <FieldNode path={rootPath} field={rootField} value={value} shared={{ ...rest, draft, without }} />
    </div>
  );
}

type Shared = Omit<SchemaFormProps, "rootPath" | "schema" | "value" | "draft" | "without"> & {
  draft: boolean;
  without: readonly string[];
};

interface NodeProps {
  path: readonly PathSegment[];
  field: FieldDescriptor;
  value: unknown;
  shared: Shared;
}

function Problems({ of }: { of: readonly Problem[] }) {
  return of.map((p, i) => (
    <p key={`${p.message}-${String(i)}`} className={styles.problemText} role="alert">
      {p.message}
    </p>
  ));
}

function FieldNode({ path, field, value, shared }: NodeProps) {
  const { dirtyPaths, problems, onChange } = shared;
  const tools = useFormTools();
  const key = pathKey(path);
  const name = String(path[path.length - 1] ?? "");
  const dirty = dirtyPaths.has(key);
  const own = problems.filter((p) => {
    const at = pathKey(p.path);
    return at === key || (field.kind === "localized" && (at === `${key}.tr` || at === `${key}.en`));
  });

  const frame = (children: ReactNode) => (
    <div className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={key}>
      {children}
      <Problems of={own} />
    </div>
  );
  const head = (
    <span className={styles.fieldHeader}>
      <span className={styles.fieldLabel}>{field.title}</span>
      <span className={styles.badges}>
        {dirty && <span className={styles.badgeDirty}>Değişti</span>}
        {field.optional && <span className={styles.badgeMuted}>İsteğe bağlı</span>}
      </span>
    </span>
  );

  if (field.kind === "localized") {
    const text = isLocalizedValue(value) ? value : NONE;
    if (field.rawSchema.perLanguage) {
      return (
        <div className={styles.twoCol}>
          {(["tr", "en"] as const).map((lang) => (
            <MediaField
              key={lang}
              label={`${field.title} (${nameOf(lang)}, PDF)`}
              kind="pdf"
              src={text[lang]}
              draft={shared.draft}
              dirty={dirtyPaths.has(`${key}.${lang}`)}
              pathId={`${key}.${lang}`}
              problems={problems.filter((p) => pathKey(p.path) === `${key}.${lang}`)}
              onChangeSrc={(src) => {
                onChange(path, { ...text, [lang]: src });
              }}
            />
          ))}
        </div>
      );
    }
    return (
      <LocalizedField
        label={field.title}
        value={text}
        onChange={(next) => {
          onChange(path, next);
        }}
        multiline={field.multiline}
        maxLength={field.maxLength}
        optional={field.optional}
        dirty={dirty}
        problems={own}
        pathId={key}
      />
    );
  }

  if (field.kind === "boolean") {
    const checked = Boolean(value);
    const label = name === "visible" || name === "on" ? "Sitede göster" : field.title;
    return frame(
      <div className={styles.switchRow}>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          className={styles.switchBtn}
          onClick={() => {
            onChange(path, !checked);
          }}
        >
          <span className={styles.switchKnob} />
        </button>
        <span className={styles.fieldLabel}>{label}</span>
        {dirty && <span className={styles.badgeDirty}>Değişti</span>}
      </div>,
    );
  }

  if (field.kind === "enum" && field.options) {
    return frame(
      <label className={styles.field}>
        {head}
        <select
          value={typeof value === "string" ? value : (field.options[0] ?? "")}
          onChange={(e) => {
            onChange(path, e.target.value);
          }}
        >
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {nameOf(opt)}
            </option>
          ))}
        </select>
      </label>,
    );
  }

  if (field.kind === "number") {
    return frame(
      <label className={styles.field}>
        {head}
        <input
          type="number"
          value={typeof value === "number" ? value : 0}
          onChange={(e) => {
            onChange(path, Number(e.target.value));
          }}
        />
      </label>,
    );
  }

  if (field.kind === "string") {
    const current = typeof value === "string" ? value : "";
    const isSourceLine = path.includes("evidence") || path.includes("codeSample");
    const kind = name === "src" && path.includes("video") ? "video" : MEDIA[name];
    if (kind && !isSourceLine) {
      return (
        <MediaField
          label={name === "poster" ? "Videonun kapak görseli" : kind === "video" ? "Video dosyası" : field.title}
          kind={kind}
          src={current}
          draft={shared.draft}
          dirty={dirty}
          pathId={key}
          problems={own}
          onChangeSrc={(src) => {
            onChange(path, src);
          }}
        />
      );
    }
    const common = {
      value: current,
      maxLength: field.maxLength,
      onChange: (e: { target: { value: string } }) => {
        onChange(path, e.target.value);
      },
    };
    return frame(
      <label className={styles.field}>
        {head}
        {field.multiline ? (
          <textarea {...common} />
        ) : (
          <input
            type="text"
            placeholder={["start", "end", "date"].includes(name) ? "2026-06" : /href|linkedin/i.test(name) ? "https://…" : ""}
            {...common}
          />
        )}
      </label>,
    );
  }

  if (field.tuple) {
    const parts = Array.isArray(value) ? (value as unknown[]) : [];
    return (
      <div className={styles.group} data-field-path={key}>
        <h4 className={styles.fieldLabel}>{field.title}</h4>
        {field.tuple.map((part, i) => (
          <FieldNode key={i} path={[...path, i]} field={part} value={parts[i]} shared={shared} />
        ))}
      </div>
    );
  }

  if (field.kind === "object" && field.properties) {
    return <ObjectNode path={path} field={field} value={value} shared={shared} own={own} />;
  }

  if (field.kind === "array" && field.item) {
    const choices =
      field.item.options?.map((id) => ({ id, name: nameOf(id) })) ?? (name === "projects" && field.item.kind === "string" ? tools.projects : null);
    if (choices) {
      const chosen = Array.isArray(value) ? value.map(String) : [];
      return frame(
        <fieldset className={styles.choices}>
          <legend className={styles.fieldLabel}>{field.title}</legend>
          {choices.map((choice) => (
            <label key={choice.id} className={styles.switchRow}>
              <input
                type="checkbox"
                checked={chosen.includes(choice.id)}
                onChange={(e) => {
                  onChange(path, e.target.checked ? [...chosen, choice.id] : chosen.filter((id) => id !== choice.id));
                }}
              />
              <span>{choice.name}</span>
            </label>
          ))}
        </fieldset>,
      );
    }
    return <ListNode path={path} field={field} item={field.item} value={value} shared={shared} own={own} />;
  }

  return null;
}

function ObjectNode({ path, field, value, shared, own }: NodeProps & { own: readonly Problem[] }) {
  const { onChange, dirtyPaths, onRequestDelete } = shared;
  const key = pathKey(path);
  const name = String(path[path.length - 1] ?? "");
  const record = isRecord(value) ? value : {};
  const properties = field.properties ?? {};

  if (properties.src && properties.width) {
    const src = typeof record.src === "string" ? record.src : "";
    return (
      <MediaField
        label={typeof path[path.length - 1] === "number" ? "Görsel" : field.title}
        kind="image"
        src={src}
        alt={isLocalizedValue(record.alt) ? record.alt : NONE}
        draft={shared.draft}
        dirty={dirtyPaths.has(`${key}.src`) || dirtyPaths.has(`${key}.alt`)}
        pathId={key}
        problems={shared.problems.filter((p) => pathKey(p.path).startsWith(key))}
        onChangeSrc={(next, file?: MediaFile) => {
          onChange(path, { ...record, src: next, width: file?.width ?? 0, height: file?.height ?? 0 });
        }}
        onChangeAlt={(alt) => {
          onChange([...path, "alt"], alt);
        }}
      />
    );
  }

  // A part that may be left out as a whole, such as the slide on the laptop.
  const leftOut = field.optional && !isRecord(value);
  const content = leftOut ? (
    <button
      type="button"
      onClick={() => {
        onChange(path, emptyEntry(field.rawSchema));
      }}
    >
      + {field.title} ekle
    </button>
  ) : (
    <>
      {Object.entries(properties)
        .filter(([child]) => child !== "id" && !shared.without.includes(child))
        .map(([child, sub]) => (
          <FieldNode key={child} path={[...path, child]} field={sub} value={record[child]} shared={shared} />
        ))}
      {field.optional && (
        <button
          type="button"
          className={`${styles.smallBtn} ${styles.dangerBtn}`}
          onClick={() => {
            onRequestDelete(`${field.title} kaldırılsın mı?`, () => {
              onChange(path, undefined);
            });
          }}
        >
          {field.title} bölümünü kaldır
        </button>
      )}
    </>
  );

  if (typeof path[path.length - 1] === "number" || path[0] === "draft" && path.length === 1) {
    return (
      <div className={styles.sectionStack} data-field-path={key}>
        {content}
        <Problems of={own} />
      </div>
    );
  }
  // The long files would be one endless page: their parts open one by one.
  const folded = path.length === 3 || (path.length === 2 && ["phone", "labels", "laptop"].includes(String(path[0])));
  return folded && name !== "lookingFor" ? (
    <details className={styles.fold} data-field-path={key}>
      <summary>{field.title}</summary>
      <div className={styles.sectionStack}>{content}</div>
      <Problems of={own} />
    </details>
  ) : (
    <div className={styles.group} data-field-path={key}>
      <h3 className={styles.groupTitle}>{field.title}</h3>
      {content}
      <Problems of={own} />
    </div>
  );
}

function ListNode({ path, field, item, value, shared, own }: NodeProps & { item: FieldDescriptor; own: readonly Problem[] }) {
  const { onChange, onRequestDelete, onUndoableDelete } = shared;
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const items: readonly unknown[] = Array.isArray(value) ? value : [];
  const fixed = field.minItems !== undefined && field.minItems === field.maxItems;
  const canAdd = !fixed && (field.maxItems === undefined || items.length < field.maxItems);
  const canDelete = !fixed && (field.minItems === undefined || items.length > field.minItems);

  const move = (from: number, to: number) => {
    if (to >= 0 && to < items.length) onChange(path, reorderList(items, from, to));
  };

  return (
    <div className={styles.group} data-field-path={pathKey(path)}>
      <div className={styles.fieldHeader}>
        <h3 className={styles.groupTitle}>
          {field.title} ({items.length})
        </h3>
        {canAdd && (
          <button
            type="button"
            className={styles.primaryBtn}
            aria-label={`${field.title}: yeni ekle`}
            onClick={() => {
              onChange(path, [...items, emptyEntry(item.rawSchema)]);
            }}
          >
            + Yeni ekle
          </button>
        )}
      </div>
      <Problems of={own} />
      <div className={styles.list}>
        {items.map((entry, idx) => {
          const title = summarizeItem(entry, idx);
          return (
            <div
              key={isRecord(entry) && typeof entry.id === "string" ? entry.id : idx}
              className={`${styles.listItem} ${dragIndex === idx ? styles.listItemDragging : ""}`}
              onDragOver={(e) => {
                if (dragIndex !== null) e.preventDefault();
              }}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) move(dragIndex, idx);
                setDragIndex(null);
              }}
              onKeyDown={(e) => {
                if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                e.preventDefault();
                e.stopPropagation();
                move(idx, e.key === "ArrowUp" ? idx - 1 : idx + 1);
              }}
            >
              <div
                className={styles.listItemBar}
                draggable
                onDragStart={(e) => {
                  e.stopPropagation();
                  setDragIndex(idx);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                }}
              >
                <span className={styles.listItemTitle}>
                  {idx + 1}. {title}
                </span>
                <div className={styles.rowActions}>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    aria-label={`${title} yukarı taşı`}
                    disabled={idx === 0}
                    onClick={() => {
                      move(idx, idx - 1);
                    }}
                  >
                    ↑ Yukarı
                  </button>
                  <button
                    type="button"
                    className={styles.smallBtn}
                    aria-label={`${title} aşağı taşı`}
                    disabled={idx === items.length - 1}
                    onClick={() => {
                      move(idx, idx + 1);
                    }}
                  >
                    ↓ Aşağı
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      className={`${styles.smallBtn} ${styles.dangerBtn}`}
                      aria-label={`${title} sil`}
                      onClick={() => {
                        onRequestDelete(`"${title}" silinsin mi?`, () => {
                          const { next, removed } = removeListItem(items, idx);
                          onChange(path, next);
                          if (removed !== undefined) onUndoableDelete(`"${title}" silindi.`, path, idx, removed);
                        });
                      }}
                    >
                      Sil
                    </button>
                  )}
                </div>
              </div>
              <FieldNode path={[...path, idx]} field={item} value={entry} shared={shared} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
