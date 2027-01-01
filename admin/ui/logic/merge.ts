import type { Content, ContentName } from "../../api.ts";
import { isRecord, type PathSegment } from "./content.ts";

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

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEqual(item, b[i]));
  }
  if (isRecord(a) && isRecord(b)) {
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
  }
  return false;
}

function isIdRecord(value: unknown): value is Record<string, unknown> & { id: string } {
  return isRecord(value) && typeof value.id === "string" && value.id.length > 0;
}

function isIdList(base: unknown[], local: unknown[], remote: unknown[]): boolean {
  if (base.length === 0 && local.length === 0 && remote.length === 0) return false;
  return base.every(isIdRecord) && local.every(isIdRecord) && remote.every(isIdRecord);
}

function mergeIdArray(
  base: readonly (Record<string, unknown> & { id: string })[],
  local: readonly (Record<string, unknown> & { id: string })[],
  remote: readonly (Record<string, unknown> & { id: string })[],
  path: readonly PathSegment[],
  appliedPaths: PathSegment[][],
  conflicts: MergeConflict[],
): unknown[] {
  const baseMap = new Map(base.map((item) => [item.id, item]));
  const localMap = new Map(local.map((item) => [item.id, item]));
  const remoteMap = new Map(remote.map((item) => [item.id, item]));

  const baseIds = base.map((x) => x.id);
  const localIds = local.map((x) => x.id);
  const remoteIds = remote.map((x) => x.id);

  // Respect remote order if remote reordered or inserted; if only local reordered, respect local order.
  const onlyLocalReordered = deepEqual(baseIds, remoteIds) && !deepEqual(baseIds, localIds);
  const primaryIds = onlyLocalReordered ? localIds : remoteIds;
  const secondaryIds = onlyLocalReordered ? remoteIds : localIds;

  const orderedIds: string[] = [];
  const seen = new Set<string>();
  for (const id of [...primaryIds, ...secondaryIds]) {
    if (!seen.has(id)) {
      seen.add(id);
      orderedIds.push(id);
    }
  }

  const result: unknown[] = [];
  for (const id of orderedIds) {
    const b = baseMap.get(id);
    const l = localMap.get(id);
    const r = remoteMap.get(id);
    const itemPath = [...path, id];

    if (b && l && r) {
      result.push(mergeNode(b, l, r, itemPath, appliedPaths, conflicts));
    } else if (b && l && !r) {
      // Deleted on remote.
      if (deepEqual(b, l)) {
        // Unchanged locally -> accept remote deletion.
        continue;
      }
      // Edited locally AND deleted remotely -> conflict, keep local entry so its text stays visible.
      conflicts.push({
        path: itemPath,
        label: itemPath.join(" › "),
        localValue: l,
        remoteValue: undefined,
      });
      appliedPaths.push(itemPath);
      result.push(structuredClone(l));
    } else if (b && !l && r) {
      // Deleted locally.
      if (deepEqual(b, r)) {
        // Unchanged remotely -> accept local deletion.
        appliedPaths.push(itemPath);
        continue;
      }
      // Edited remotely AND deleted locally -> conflict, keep remote entry.
      conflicts.push({
        path: itemPath,
        label: itemPath.join(" › "),
        localValue: undefined,
        remoteValue: r,
      });
      result.push(structuredClone(r));
    } else if (!b && l && !r) {
      // Added locally.
      appliedPaths.push(itemPath);
      result.push(structuredClone(l));
    } else if (!b && !l && r) {
      // Added remotely.
      result.push(structuredClone(r));
    } else if (!b && l && r) {
      // Both added an entry with the same id.
      if (deepEqual(l, r)) {
        result.push(structuredClone(l));
      } else {
        conflicts.push({
          path: itemPath,
          label: itemPath.join(" › "),
          localValue: l,
          remoteValue: r,
        });
        appliedPaths.push(itemPath);
        result.push(structuredClone(l));
      }
    }
  }

  return result;
}

function mergeNode(
  base: unknown,
  local: unknown,
  remote: unknown,
  path: readonly PathSegment[],
  appliedPaths: PathSegment[][],
  conflicts: MergeConflict[],
): unknown {
  if (deepEqual(base, local)) return structuredClone(remote);
  if (deepEqual(base, remote)) {
    appliedPaths.push([...path]);
    return structuredClone(local);
  }
  if (deepEqual(local, remote)) return structuredClone(local);

  if (Array.isArray(base) && Array.isArray(local) && Array.isArray(remote)) {
    if (isIdList(base, local, remote)) {
      return mergeIdArray(
        base as (Record<string, unknown> & { id: string })[],
        local as (Record<string, unknown> & { id: string })[],
        remote as (Record<string, unknown> & { id: string })[],
        path,
        appliedPaths,
        conflicts,
      );
    }
    // Non-ID array changed on both sides -> conflict, keep local.
    conflicts.push({
      path: [...path],
      label: path.join(" › "),
      localValue: local,
      remoteValue: remote,
    });
    appliedPaths.push([...path]);
    return structuredClone(local);
  }

  if (isRecord(base) && isRecord(local) && isRecord(remote)) {
    const out: Record<string, unknown> = {};
    const keys = new Set([...Object.keys(base), ...Object.keys(local), ...Object.keys(remote)]);
    for (const k of keys) {
      const mergedVal = mergeNode(base[k], local[k], remote[k], [...path, k], appliedPaths, conflicts);
      if (mergedVal !== undefined) out[k] = mergedVal;
    }
    return out;
  }

  // Leaf conflict: both sides changed to different values -> keep local and record conflict.
  conflicts.push({
    path: [...path],
    label: path.join(" › "),
    localValue: local,
    remoteValue: remote,
  });
  appliedPaths.push([...path]);
  return structuredClone(local);
}

/**
 * Three-way merge for HTTP 409 ("Güncel halini al, yazdıklarımı koru").
 * Compares ID-bearing lists by `id` (never by position), preserves local edits on top of
 * remote changes, and keeps locally edited entries visible even when deleted remotely.
 */
export function mergeAfterConflict(base: Content, local: Content, remote: Content): MergeResult {
  const appliedPaths: PathSegment[][] = [];
  const conflicts: MergeConflict[] = [];
  const merged = structuredClone(remote);

  for (const key of Object.keys(local) as ContentName[]) {
    merged[key] = mergeNode(base[key], local[key], remote[key], [key], appliedPaths, conflicts);
  }

  return { merged, appliedPaths, conflicts };
}
