import { describe, expect, it } from "vitest";

import { MOCK_CONTENT } from "../mock/data.ts";
import { getAtPath, setAtPath } from "./content.ts";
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
});
