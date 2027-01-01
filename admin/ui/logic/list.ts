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

/** Inserts `item` at `index` (clamped to `[0, items.length]`), used for undo and adding. */
export function insertListItem<T>(items: readonly T[], index: number, item: T): T[] {
  const clamped = Math.max(0, Math.min(items.length, index));
  const next = [...items];
  next.splice(clamped, 0, item);
  return next;
}
