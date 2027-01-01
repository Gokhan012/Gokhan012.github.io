import { useState } from "react";

import type { Problem } from "../../api.ts";
import { isLocalizedValue, isRecord, pathKey, type PathSegment } from "../logic/content.ts";
import { removeListItem, reorderList } from "../logic/list.ts";
import { createEmptyValue, schemaToField, type FieldDescriptor, type JsonSchema } from "../logic/schema.ts";
import styles from "./Layout.module.css";
import { LocalizedField } from "./LocalizedField.tsx";
import { PublicRepoWarning } from "./PublicRepoWarning.tsx";

export interface SchemaFormProps {
  rootPath: readonly PathSegment[];
  schema: JsonSchema;
  value: unknown;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;
}

function problemsFor(problems: readonly Problem[], path: readonly PathSegment[]): Problem[] {
  const key = pathKey(path);
  return problems.filter((p) => {
    const pk = pathKey(p.path);
    return pk === key || pk === `${key}.tr` || pk === `${key}.en`;
  });
}

function summarizeItem(item: unknown, index: number): string {
  if (typeof item === "string") return item || `Öğe ${String(index + 1)}`;
  if (isRecord(item)) {
    for (const k of ["name", "title", "question"]) {
      const v = item[k];
      if (isLocalizedValue(v) && (v.tr || v.en)) return v.tr || v.en;
      if (typeof v === "string" && v) return v;
    }
  }
  return `Öğe ${String(index + 1)}`;
}

/** Schema-driven form renderer (hides internal `id` fields, respects fixed-length lists, supports keyboard & drag reorder). */
export function SchemaForm({
  rootPath,
  schema,
  value,
  onChange,
  dirtyPaths,
  problems,
  onRequestDelete,
  onUndoableDelete,
}: SchemaFormProps) {
  const rootField = schemaToField(schema, String(rootPath[rootPath.length - 1] ?? ""));
  const hasVisibleSwitch =
    rootField.kind === "array" && rootField.item?.kind === "object" && Boolean(rootField.item.properties?.visible);

  return (
    <div className={styles.sectionStack}>
      {hasVisibleSwitch && <PublicRepoWarning />}
      <FieldNode
        path={rootPath}
        field={rootField}
        value={value}
        onChange={onChange}
        dirtyPaths={dirtyPaths}
        problems={problems}
        onRequestDelete={onRequestDelete}
        onUndoableDelete={onUndoableDelete}
      />
    </div>
  );
}

interface FieldNodeProps {
  path: readonly PathSegment[];
  field: FieldDescriptor;
  value: unknown;
  onChange: (path: readonly PathSegment[], next: unknown) => void;
  dirtyPaths: ReadonlySet<string>;
  problems: readonly Problem[];
  onRequestDelete: (label: string, confirm: () => void) => void;
  onUndoableDelete: (message: string, listPath: readonly PathSegment[], index: number, removedItem: unknown) => void;
}

function FieldNode({
  path,
  field,
  value,
  onChange,
  dirtyPaths,
  problems,
  onRequestDelete,
  onUndoableDelete,
}: FieldNodeProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const key = pathKey(path);
  const dirty = dirtyPaths.has(key);
  const fieldProblems = problemsFor(problems, path);

  if (field.kind === "localized") {
    const loc = isLocalizedValue(value) ? value : { tr: "", en: "" };
    return (
      <LocalizedField
        label={field.title}
        value={loc}
        onChange={(next) => {
          onChange(path, next);
        }}
        multiline={field.multiline}
        maxLength={field.maxLength}
        optional={field.optional}
        dirty={dirty}
        problems={fieldProblems}
        pathId={key}
      />
    );
  }

  if (field.kind === "boolean") {
    const checked = Boolean(value);
    const label = path[path.length - 1] === "visible" ? "Sitede göster" : field.title;
    return (
      <div className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={key}>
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
        </div>
      </div>
    );
  }

  if (field.kind === "enum" && field.options) {
    const current = typeof value === "string" ? value : field.options[0] ?? "";
    return (
      <label className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={key}>
        <span className={styles.fieldHeader}>
          <span className={styles.fieldLabel}>{field.title}</span>
          {dirty && <span className={styles.badgeDirty}>Değişti</span>}
        </span>
        <select
          value={current}
          onChange={(e) => {
            onChange(path, e.target.value);
          }}
        >
          {field.options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (field.kind === "number") {
    const current = typeof value === "number" ? value : 0;
    return (
      <label className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={key}>
        <span className={styles.fieldHeader}>
          <span className={styles.fieldLabel}>{field.title}</span>
          {dirty && <span className={styles.badgeDirty}>Değişti</span>}
        </span>
        <input
          type="number"
          value={current}
          onChange={(e) => {
            onChange(path, Number(e.target.value));
          }}
        />
      </label>
    );
  }

  if (field.kind === "string") {
    const current = typeof value === "string" ? value : "";
    return (
      <label className={`${styles.field} ${dirty ? styles.fieldDirty : ""}`} data-field-path={key}>
        <span className={styles.fieldHeader}>
          <span className={styles.fieldLabel}>{field.title}</span>
          <span className={styles.badges}>
            {dirty && <span className={styles.badgeDirty}>Değişti</span>}
            {field.optional && <span className={styles.badgeMuted}>İsteğe bağlı</span>}
          </span>
        </span>
        {field.multiline ? (
          <textarea
            value={current}
            maxLength={field.maxLength}
            onChange={(e) => {
              onChange(path, e.target.value);
            }}
          />
        ) : (
          <input
            type="text"
            value={current}
            maxLength={field.maxLength}
            onChange={(e) => {
              onChange(path, e.target.value);
            }}
          />
        )}
        {fieldProblems.map((p, i) => (
          <p key={`${p.message}-${String(i)}`} className={styles.problemText} role="alert">
            {p.message}
          </p>
        ))}
      </label>
    );
  }

  if (field.kind === "object" && field.properties) {
    const obj = isRecord(value) ? value : {};
    return (
      <div className={styles.group}>
        <h3 className={styles.groupTitle}>{field.title}</h3>
        {Object.entries(field.properties)
          .filter(([propKey]) => propKey !== "id")
          .map(([propKey, subField]) => (
            <FieldNode
              key={propKey}
              path={[...path, propKey]}
              field={subField}
              value={obj[propKey]}
              onChange={onChange}
              dirtyPaths={dirtyPaths}
              problems={problems}
              onRequestDelete={onRequestDelete}
              onUndoableDelete={onUndoableDelete}
            />
          ))}
      </div>
    );
  }

  if (field.kind === "array" && field.item) {
    const items = Array.isArray(value) ? value : [];
    const itemField = field.item;
    const isFixedLength = field.minItems !== undefined && field.minItems === field.maxItems;
    const canAdd = !isFixedLength && (field.maxItems === undefined || items.length < field.maxItems);
    const canDelete = !isFixedLength && (field.minItems === undefined || items.length > field.minItems);

    const move = (from: number, to: number) => {
      if (to < 0 || to >= items.length) return;
      onChange(path, reorderList(items, from, to));
    };

    const removeAt = (idx: number) => {
      const label = summarizeItem(items[idx], idx);
      onRequestDelete(`"${label}" silinsin mi?`, () => {
        const { next, removed } = removeListItem(items, idx);
        onChange(path, next);
        if (removed !== undefined) {
          onUndoableDelete(`"${label}" silindi.`, path, idx, removed);
        }
      });
    };

    return (
      <div className={styles.group}>
        <div className={styles.fieldHeader}>
          <h3 className={styles.groupTitle}>
            {field.title} ({items.length})
          </h3>
          {canAdd && (
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={() => {
                onChange(path, [...items, createEmptyValue(itemField)]);
              }}
            >
              + Yeni ekle
            </button>
          )}
        </div>
        <div className={styles.list}>
          {items.map((item, idx) => {
            const title = summarizeItem(item, idx);
            return (
              <div
                key={`${key}-${String(idx)}`}
                className={`${styles.listItem} ${dragIndex === idx ? styles.listItemDragging : ""}`}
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
                          removeAt(idx);
                        }}
                      >
                        Sil
                      </button>
                    )}
                  </div>
                </div>
                <FieldNode
                  path={[...path, idx]}
                  field={itemField}
                  value={item}
                  onChange={onChange}
                  dirtyPaths={dirtyPaths}
                  problems={problems}
                  onRequestDelete={onRequestDelete}
                  onUndoableDelete={onUndoableDelete}
                />
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
}
