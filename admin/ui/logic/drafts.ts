import type { Content, Draft } from "../../api.ts";
import { mergeAfterConflict } from "./merge.ts";

export type Edited = Readonly<Record<string, Draft>>;

const find = (drafts: readonly Draft[], id: string) => drafts.find((draft) => draft.id === id);

/** All drafts a person can open: also one that another window deleted while it was being edited here. */
export function openDrafts(saved: readonly Draft[], edited: Edited): readonly Draft[] {
  return [...saved, ...Object.values(edited).filter((draft) => !find(saved, draft.id))];
}

/**
 * The open edits after `sent` was saved. `saved` are these drafts as each answer gave them: a later list may already hold
 * the work of another window. What was typed while it was on its way stays an edit, now on top of the saved
 * state.
 */
export function afterSaving(edited: Edited, sent: readonly Draft[], saved: readonly Draft[]): Record<string, Draft> {
  const next: Record<string, Draft> = {};
  for (const [id, draft] of Object.entries(edited)) {
    const mine = find(sent, id);
    if (mine === draft) continue;
    next[id] = mine ? { ...draft, changed: find(saved, id)?.changed ?? draft.changed } : draft;
  }
  return next;
}

/** Puts the open edits on top of what another window saved. Where both changed the same, the edit here stays. */
export function mergeDrafts(
  before: readonly Draft[],
  edited: Edited,
  now: readonly Draft[],
): { edited: Record<string, Draft>; conflicts: number } {
  let conflicts = 0;
  const next = Object.entries(edited).map(([id, draft]): [string, Draft] => {
    const base = find(before, id);
    const other = find(now, id);
    // Deleted elsewhere: it stays open here as a new draft, and only saving brings it back.
    if (!other) return [id, { ...draft, changed: "" }];
    if (!base || other.changed === draft.changed) return [id, draft];
    const as = ({ entry }: Draft) => ({ projects: [entry] }) as unknown as Content;
    const result = mergeAfterConflict(as(base), as(draft), as(other));
    conflicts += result.conflicts.length;
    return [id, { ...draft, entry: (result.merged.projects as unknown[])[0], changed: other.changed }];
  });
  return { edited: Object.fromEntries(next), conflicts };
}
