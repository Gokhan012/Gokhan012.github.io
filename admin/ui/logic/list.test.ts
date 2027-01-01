import { describe, expect, it } from "vitest";

import { newId, removeListItem, reorderList, restoreDeletedItem } from "./list.ts";

describe("admin list helpers", () => {
  it("reorders items without mutating the source array", () => {
    const src = ["a", "b", "c", "d"];
    expect(reorderList(src, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(reorderList(src, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(reorderList(src, 1, 1)).toEqual(src);
    expect(reorderList(src, -1, 2)).toEqual(src);
    expect(src).toEqual(["a", "b", "c", "d"]);
  });

  it("undo preserves edits made to other items AFTER the deletion", () => {
    const initial = [
      { id: "a", title: "Birinci" },
      { id: "b", title: "İkinci" },
      { id: "c", title: "Üçüncü" },
    ];
    // 1. Delete index 1 ("İkinci")
    const { next: afterDelete, removed } = removeListItem(initial, 1);
    expect(removed?.id).toBe("b");

    // 2. Edit another item ("Üçüncü" -> "Üçüncü (düzenlendi)") BEFORE clicking Undo
    const afterLaterEdit = afterDelete.map((item) =>
      item.id === "c" ? { ...item, title: "Üçüncü (düzenlendi)" } : item,
    );

    // 3. Click Undo: "İkinci" comes back AND "Üçüncü (düzenlendi)" is preserved!
    expect(removed).toBeDefined();
    if (!removed) return;
    const afterUndo = restoreDeletedItem(afterLaterEdit, 1, removed);
    expect(afterUndo).toEqual([
      { id: "a", title: "Birinci" },
      { id: "b", title: "İkinci" },
      { id: "c", title: "Üçüncü (düzenlendi)" },
    ]);
  });

  it("generates short schema-valid unique IDs via crypto.randomUUID", () => {
    const a = newId("proje");
    const b = newId("proje");
    expect(a).toMatch(/^[a-z][a-z0-9-]*$/);
    expect(a).not.toBe(b);
    expect(a.length).toBeLessThanOrEqual(16);
  });
});
