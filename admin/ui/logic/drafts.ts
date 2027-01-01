import type { Content, Draft } from "../../api.ts";
import { mergeAfterConflict } from "./merge.ts";

export type Edited = Readonly<Record<string, Draft>>;

const find = (drafts: readonly Draft[], id: string) => drafts.find((draft) => draft.id === id);

/**
 * The open edits after `sent` was saved. What was typed while it was on its way stays an edit, now on top of the saved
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
    if (!base || !other || other.changed === draft.changed) return [id, draft];
    const as = ({ entry }: Draft) => ({ projects: [entry] }) as unknown as Content;
    const result = mergeAfterConflict(as(base), as(draft), as(other));
    conflicts += result.conflicts.length;
    return [id, { ...draft, entry: (result.merged.projects as unknown[])[0], changed: other.changed }];
  });
  return { edited: Object.fromEntries(next), conflicts };
}
