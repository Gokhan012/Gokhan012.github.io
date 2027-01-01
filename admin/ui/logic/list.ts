/** Generates a short, schema-valid ID (`^[a-z][a-z0-9-]*$`) using `crypto.randomUUID()`. */
export function newId(prefix = "oge"): string {
  const cleanPrefix = prefix.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+/, "") || "oge";
  const random = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  return `${cleanPrefix}-${random}`;
}

/** Moves the item at `from` to `to`, returning a new array without mutating `items`. */
export function reorderList<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return [...items];
  copy.splice(to, 0, moved);
  return copy;
}

/** Removes the item at `index` and returns both the new array and the removed item for undo. */
export function removeListItem<T>(items: readonly T[], index: number): { next: T[]; removed: T | undefined } {
  if (index < 0 || index >= items.length) return { next: [...items], removed: undefined };
  const next = [...items];
  const [removed] = next.splice(index, 1);
  return { next, removed };
}

/**
 * Reinserts a previously deleted `item` at `index` (clamped to `[0, current.length]`) into the
 * CURRENT list so edits made after the deletion are never lost.
 */
export function restoreDeletedItem<T>(current: readonly T[], index: number, item: T): T[] {
  const clamped = Math.max(0, Math.min(current.length, index));
  const next = [...current];
  next.splice(clamped, 0, item);
  return next;
}
