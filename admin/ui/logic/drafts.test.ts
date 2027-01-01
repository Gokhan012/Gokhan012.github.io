import { describe, expect, it } from "vitest";

import type { Draft } from "../../api.ts";
import { afterSaving, mergeDrafts, openDrafts } from "./drafts.ts";

const draft = (tr: string, en: string, changed = "1"): Draft => ({
  id: "a",
  list: "skills",
  entry: { id: "a", name: { tr, en } },
  changed,
});

describe("afterSaving", () => {
  it("keeps what was typed while the draft was being saved", () => {
    const sent = draft("First", "");
    const typed = draft("Second", "");
    const saved = [draft("First", "", "2")];
    expect(afterSaving({ a: typed }, [sent], saved)).toEqual({ a: draft("Second", "", "2") });
    expect(afterSaving({ a: sent }, [sent], saved)).toEqual({});
  });
  it("leaves the other drafts alone", () => {
    const other = { ...draft("Other", ""), id: "b" };
    expect(afterSaving({ b: other }, [draft("First", "")], [])).toEqual({ b: other });
  });
});

describe("mergeDrafts", () => {
  it("joins what two windows wrote into different fields", () => {
    const result = mergeDrafts([draft("Eski", "Old")], { a: draft("Eski", "New") }, [draft("Yeni", "Old", "2")]);
    expect(result).toEqual({ edited: { a: draft("Yeni", "New", "2") }, conflicts: 0 });
  });
  it("keeps the text of this window where both wrote, and says so", () => {
    const result = mergeDrafts([draft("Eski", "")], { a: draft("Benim", "") }, [draft("Diğer", "", "2")]);
    expect(result).toEqual({ edited: { a: draft("Benim", "", "2") }, conflicts: 1 });
  });
  it("keeps the edit of a draft that was deleted in the other window", () => {
    const mine = draft("Benim", "");
    const { edited } = mergeDrafts([draft("Eski", "")], { a: mine }, []);
    expect(edited).toEqual({ a: draft("Benim", "", "") });
    expect(openDrafts([], edited)).toEqual([draft("Benim", "", "")]);
  });
});
