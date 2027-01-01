import type { Content, ContentName } from "../../api.ts";
import { getAtPath, isRecord, pathKey, setAtPath, type PathSegment } from "./content.ts";

export interface MergeConflict {
  path: readonly PathSegment[];
  label: string;
  localValue: unknown;
  remoteValue: unknown;
}

export interface MergeResult {
  merged: Content;
  appliedPaths: readonly (readonly PathSegment[])[];
  conflicts: readonly MergeConflict[];
}

function collectLeafChanges(before: unknown, after: unknown, path: PathSegment[], out: PathSegment[][]) {
  if (Object.is(before, after)) return;
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length) {
      out.push(path);
      return;
    }
    for (let i = 0; i < after.length; i++) {
      collectLeafChanges(before[i], after[i], [...path, i], out);
    }
    return;
  }
  if (isRecord(before) && isRecord(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const k of keys) {
      collectLeafChanges(before[k], after[k], [...path, k], out);
    }
    return;
  }
  out.push(path);
}

/**
 * Three-way merge for HTTP 409 ("Güncel halini al, yazdıklarımı koru").
 * Starts from `remote`, applies every path changed between `base` and `local`,
 * and reports any path that was changed on BOTH `local` and `remote` to different values.
 */
export function mergeAfterConflict(base: Content, local: Content, remote: Content): MergeResult {
  const localChanges: PathSegment[][] = [];
  const remoteChanges: PathSegment[][] = [];

  for (const key of Object.keys(local) as ContentName[]) {
    collectLeafChanges(base[key], local[key], [key], localChanges);
    collectLeafChanges(base[key], remote[key], [key], remoteChanges);
  }

  const remoteChangedKeys = new Set(remoteChanges.map((p) => pathKey(p)));
  let merged = structuredClone(remote);
  const conflicts: MergeConflict[] = [];

  for (const path of localChanges) {
    const localVal = getAtPath(local, path);
    const remoteVal = getAtPath(remote, path);
    const key = pathKey(path);
    const overlapsRemote =
      remoteChangedKeys.has(key) ||
      remoteChanges.some((rp) => {
        const rk = pathKey(rp);
        return key.startsWith(`${rk}.`) || rk.startsWith(`${key}.`);
      });

    if (overlapsRemote && JSON.stringify(localVal) !== JSON.stringify(remoteVal)) {
      conflicts.push({
        path,
        label: path.join(" › "),
        localValue: localVal,
        remoteValue: remoteVal,
      });
    }
    merged = setAtPath(merged, path, structuredClone(localVal));
  }

  return { merged, appliedPaths: localChanges, conflicts };
}
