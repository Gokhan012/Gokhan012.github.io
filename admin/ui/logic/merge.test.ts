import { describe, expect, it } from "vitest";

import { MOCK_CONTENT } from "../mock/data.ts";
import { getAtPath, isRecord, setAtPath } from "./content.ts";
import { mergeAfterConflict } from "./merge.ts";

describe("mergeAfterConflict (409 recovery)", () => {
  it("preserves non-overlapping local edits on top of newer remote changes with zero conflicts", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["site", "home", "title", "tr"], "Gökhan Arda (Yerel)");
    const remote = setAtPath(base, ["texts", "portfolio", "email"], "yeni@example.com");

    const { merged, conflicts, appliedPaths } = mergeAfterConflict(base, local, remote);
    expect(conflicts).toEqual([]);
    expect(appliedPaths.length).toBe(1);
    expect(getAtPath(merged, ["site", "home", "title", "tr"])).toBe("Gökhan Arda (Yerel)");
    expect(getAtPath(merged, ["texts", "portfolio", "email"])).toBe("yeni@example.com");
  });

  it("keeps local value and lists conflicts when both local and remote edited the same field", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["projects", 0, "name", "tr"], "TanıKode Yerel");
    const remote = setAtPath(base, ["projects", 0, "name", "tr"], "TanıKode Sunucu");

    const { merged, conflicts } = mergeAfterConflict(base, local, remote);
    expect(getAtPath(merged, ["projects", 0, "name", "tr"])).toBe("TanıKode Yerel");
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.localValue).toBe("TanıKode Yerel");
    expect(conflicts[0]?.remoteValue).toBe("TanıKode Sunucu");
  });

  it("does not report a conflict when both sides made the exact same edit", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["projects", 0, "name", "tr"], "Aynı Ad");
    const remote = setAtPath(base, ["projects", 0, "name", "tr"], "Aynı Ad");

    const { conflicts } = mergeAfterConflict(base, local, remote);
    expect(conflicts).toEqual([]);
  });

  it("merges ID-based lists by id when remote inserts a new entry before the locally edited one", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["projects", 1, "name", "tr"], "CrewUp Yerel Güncelleme");
    const remoteProjects = structuredClone(base.projects as Record<string, unknown>[]);
    remoteProjects.unshift({ ...structuredClone(remoteProjects[0]), id: "yeni-remote", name: { tr: "Yeni Remote", en: "New Remote" } });
    const remote = { ...structuredClone(base), projects: remoteProjects };

    const { merged, conflicts } = mergeAfterConflict(base, local, remote);
    expect(conflicts).toEqual([]);
    const list = merged.projects as Record<string, unknown>[];
    expect(list.map((p) => p.id)).toEqual(["yeni-remote", "tanikode", "crewup"]);
    expect((list[1]?.name as { tr: string }).tr).toBe("TanıKode");
    expect((list[2]?.name as { tr: string }).tr).toBe("CrewUp Yerel Güncelleme");
  });

  it("merges ID-based lists by id when remote reorders entries while local edits one", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["projects", 1, "description", "tr"], "Yerel ekip açıklaması");
    const remoteProjects = structuredClone(base.projects as Record<string, unknown>[]).reverse();
    const remote = { ...structuredClone(base), projects: remoteProjects };

    const { merged, conflicts } = mergeAfterConflict(base, local, remote);
    expect(conflicts).toEqual([]);
    const list = merged.projects as Record<string, unknown>[];
    expect(list.map((p) => p.id)).toEqual(["crewup", "tanikode"]);
    expect((list[0]?.description as { tr: string }).tr).toBe("Yerel ekip açıklaması");
    expect((list[1]?.name as { tr: string }).tr).toBe("TanıKode");
  });

  it("reports a conflict and keeps the locally edited entry visible when remote deleted it", () => {
    const base = structuredClone(MOCK_CONTENT);
    const local = setAtPath(base, ["projects", 1, "description", "tr"], "Silinmemesi gereken metin");
    const remoteProjects = (base.projects as Record<string, unknown>[]).filter((p) => p.id !== "crewup");
    const remote = { ...structuredClone(base), projects: remoteProjects };

    const { merged, conflicts } = mergeAfterConflict(base, local, remote);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0]?.path).toEqual(["projects", "crewup"]);
    const list = merged.projects as Record<string, unknown>[];
    const kept = list.find((p) => p.id === "crewup");
    expect(isRecord(kept)).toBe(true);
    expect((kept?.description as { tr: string }).tr).toBe("Silinmemesi gereken metin");
  });

  it("keeps both entries with zero conflicts when both local and remote add a new entry", () => {
    const base = structuredClone(MOCK_CONTENT);
    const template = (base.projects as Record<string, unknown>[])[0];
    const localProjects = [...(base.projects as Record<string, unknown>[]), { ...structuredClone(template), id: "yerel-ek", name: { tr: "Yerel Ek", en: "Local Add" } }];
    const remoteProjects = [...(base.projects as Record<string, unknown>[]), { ...structuredClone(template), id: "uzak-ek", name: { tr: "Uzak Ek", en: "Remote Add" } }];

    const { merged, conflicts } = mergeAfterConflict(
      base,
      { ...structuredClone(base), projects: localProjects },
      { ...structuredClone(base), projects: remoteProjects },
    );
    expect(conflicts).toEqual([]);
    const ids = (merged.projects as Record<string, unknown>[]).map((p) => p.id);
    expect(ids).toEqual(["tanikode", "crewup", "uzak-ek", "yerel-ek"]);
  });
});
