import { describe, expect, it } from "vitest";

import { MOCK_CONTENT, MOCK_SCHEMA } from "../mock/data.ts";
import {
  computeDirtyState,
  countMissingTranslations,
  getAtPath,
  searchContentTexts,
  setAtPath,
  targetForProblem,
} from "./content.ts";

describe("admin content logic", () => {
  it("tracks dirty paths and dirty menus immutably, clearing when typed back to original", () => {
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

    const reverted = setAtPath(edited, ["projects", 0, "name", "tr"], "TanıKode");
    expect(computeDirtyState(saved, reverted).hasChanges).toBe(false);
  });

  it("maps section paths vs profile paths inside site.json to different menus", () => {
    const saved = structuredClone(MOCK_CONTENT);
    const edited = setAtPath(saved, ["site", "sections", 0, "visible"], false);
    const dirty = computeDirtyState(saved, edited);
    expect(dirty.dirtyMenus.has("sections")).toBe(true);
    expect(dirty.dirtyMenus.has("profile")).toBe(false);
  });

  it("counts missing translations ONLY for required bilingual fields (ignores optional and perLanguage CV)", () => {
    const withTrCvOnly = setAtPath(MOCK_CONTENT, ["site", "profile", "cv"], {
      tr: "/media/gokhan-cv-tr.pdf",
      en: "",
    });
    const report = countMissingTranslations(withTrCvOnly, MOCK_SCHEMA);
    // profile.cv (perLanguage + optional) and profile.lookingFor.text (optional) must NOT be counted!
    expect(report.byMenu.profile).toBe(0);
    // projects[0].chapters[0].text.en is empty and required -> counted!
    expect(report.byMenu.projects).toBe(1);
    expect(report.total).toBe(1);
    expect(report.missingByPath.has("site.profile.cv")).toBe(false);
    expect(report.missingByPath.has("site.profile.lookingFor.text")).toBe(false);
    expect(report.missingByPath.get("projects.0.chapters.0.text")).toBe("en");
  });

  it("counts a missing Turkish side as 'tr'", () => {
    const edited = setAtPath(MOCK_CONTENT, ["experience", 0, "title", "tr"], "");
    const report = countMissingTranslations(edited, MOCK_SCHEMA);
    expect(report.byMenu.experience).toBe(1);
    expect(report.missingByPath.get("experience.0.title")).toBe("tr");
  });

  it("searches across all content files while skipping internal ids", () => {
    const hits = searchContentTexts(MOCK_CONTENT, "Roslyn");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.menu).toBe("projects");
    expect(hits[0]?.projectIndex).toBe(0);

    // Internal id "hak" should not appear as a search hit
    const idHits = searchContentTexts(MOCK_CONTENT, "education");
    expect(idHits.every((h) => h.path[h.path.length - 1] !== "id")).toBe(true);

    expect(searchContentTexts(MOCK_CONTENT, "a")).toEqual([]);
  });

  it("maps server Problems to navigable menu, project index, and fieldPath", () => {
    const projTarget = targetForProblem({
      kind: "error",
      path: ["projects", 1, "name", "en"],
      message: "İngilizce ad zorunlu",
    });
    expect(projTarget).toEqual({
      menu: "projects",
      projectIndex: 1,
      fieldPath: "projects.1.name",
      message: "İngilizce ad zorunlu",
      kind: "error",
    });

    const profileTarget = targetForProblem({
      kind: "error",
      path: ["site", "home", "title", "tr"],
      message: "Başlık boş olamaz",
    });
    expect(profileTarget.menu).toBe("profile");
    expect(profileTarget.fieldPath).toBe("site.home.title");
  });
});
