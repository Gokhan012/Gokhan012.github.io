import { describe, expect, it } from "vitest";

import { codeQuestions } from "../../../src/content/code-questions";
import { slides } from "../../../src/content/laptop-slides";
import { phoneApps, phoneTexts } from "../../../src/content/phone-apps";
import { messages, projects, skills } from "../../../src/content/published";
import { collectExclusiveStrings } from "./texts";

describe("collectExclusiveStrings", () => {
  it("keeps differing strings and omits shared brand or identical strings", () => {
    const { trOnly, enOnly } = collectExclusiveStrings(
      { brand: "TanıKode", heading: "Hakkımda", nested: ["Projeler", "Python"] },
      { brand: "TanıKode", heading: "About me", nested: ["Projects", "Python"] },
      [{ name: { tr: "C# ve .NET", en: "C# and .NET" }, same: { tr: "Flutter", en: "Flutter" } }],
    );
    expect(trOnly).toEqual(["Hakkımda", "Projeler", "C# ve .NET"]);
    expect(enOnly).toEqual(["About me", "Projects", "C# and .NET"]);
  });

  it("extracts exclusive Turkish and English strings from messages and Localized content modules", () => {
    const { trOnly, enOnly } = collectExclusiveStrings(messages.tr, messages.en, [
      projects,
      skills,
      phoneApps,
      phoneTexts,
      codeQuestions,
      slides,
    ]);

    const aboutTr = messages.tr.portfolio.about.title.trim();
    const aboutEn = messages.en.portfolio.about.title.trim();
    if (aboutTr !== aboutEn && aboutTr.length >= 5 && aboutEn.length >= 5) {
      expect(trOnly).toContain(aboutTr);
      expect(enOnly).toContain(aboutEn);
    }

    const differingSkill = skills.find(
      (s) => s.name.tr.trim() !== s.name.en.trim() && s.name.tr.trim().length >= 5 && s.name.en.trim().length >= 5,
    );
    if (differingSkill) {
      expect(trOnly).toContain(differingSkill.name.tr.trim());
      expect(enOnly).toContain(differingSkill.name.en.trim());
    }

    const differingProject = projects.find(
      (p) => p.name.tr.trim() !== p.name.en.trim() && p.name.tr.trim().length >= 5 && p.name.en.trim().length >= 5,
    );
    if (differingProject) {
      expect(trOnly).toContain(differingProject.name.tr.trim());
      expect(enOnly).toContain(differingProject.name.en.trim());
    }

    const identicalProject = projects.find((p) => p.name.tr.trim() === p.name.en.trim() && p.name.tr.trim().length >= 5);
    if (identicalProject) {
      expect(trOnly).not.toContain(identicalProject.name.tr.trim());
      expect(enOnly).not.toContain(identicalProject.name.en.trim());
    }

    expect(trOnly.length).toBeGreaterThan(20);
    expect(enOnly.length).toBeGreaterThan(20);
  });
});
