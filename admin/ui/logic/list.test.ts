import { describe, expect, it } from "vitest";

import { insertListItem, removeListItem, reorderList } from "./list.ts";

describe("admin list helpers", () => {
  it("reorders items without mutating the source array", () => {
    const src = ["a", "b", "c", "d"];
    expect(reorderList(src, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(reorderList(src, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(reorderList(src, 1, 1)).toEqual(src);
    expect(reorderList(src, -1, 2)).toEqual(src);
    expect(src).toEqual(["a", "b", "c", "d"]);
  });

  it("removes and restores an item for undo", () => {
    const src = ["a", "b", "c"];
    const { next, removed } = removeListItem(src, 1);
    expect(removed).toBe("b");
    expect(next).toEqual(["a", "c"]);

    const restored = insertListItem(next, 1, removed ?? "");
    expect(restored).toEqual(["a", "b", "c"]);
  });
});
