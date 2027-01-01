import { describe, expect, it } from "vitest";

import { MOCK_CONTENT } from "../mock/data.ts";
import {
  computeDirtyState,
  countMissingTranslations,
  getAtPath,
  searchContentTexts,
  setAtPath,
} from "./content.ts";

describe("admin content logic", () => {
  it("tracks dirty paths and dirty menus immutably", () => {
    const saved = structuredClone(MOCK_CONTENT);
    expect(computeDirtyState(saved, saved).hasChanges).toBe(false);

    const edited = setAtPath(saved, ["projects", 0, "name", "tr"], "TanıKode v2");
    expect(getAtPath(saved, ["projects", 0, "name", "tr"])).toBe("TanıKode");
    expect(getAtPath(edited, ["projects", 0, "name", "tr"])).toBe("TanıKode v2");

    const dirty = computeDirtyState(saved, edited);
    expect(dirty.hasChanges).toBe(true);
    expect(dirty.dirtyPaths.has("projects.0.name.tr")).toBe(true);
    expect(dirty.dirtyPaths.has("projects.0.name")).toBe(true);
    expect(dirty.dirtyMenus.has("projects")).toBe(true);
    expect(dirty.dirtyMenus.has("profile")).toBe(false);
  });

  it("counts missing Turkish or English translations per menu", () => {
    const report = countMissingTranslations(MOCK_CONTENT);
    // In MOCK_CONTENT: profile.cv.en, profile.lookingFor.text.en, projects[0].chapters[0].text.en are empty while tr is filled.
    expect(report.total).toBe(3);
    expect(report.byMenu.profile).toBe(2);
    expect(report.byMenu.projects).toBe(1);
    expect(report.missingByPath.get("site.profile.lookingFor.text")).toBe("en");
    expect(report.missingByPath.get("projects.0.chapters.0.text")).toBe("en");
  });

  it("searches across all content files in Turkish and English", () => {
    const hits = searchContentTexts(MOCK_CONTENT, "Roslyn");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.menu).toBe("projects");

    const phoneHits = searchContentTexts(MOCK_CONTENT, "Sahil kampı");
    expect(phoneHits.some((h) => h.menu === "phone")).toBe(true);

    expect(searchContentTexts(MOCK_CONTENT, "a")).toEqual([]);
  });
});
