import { describe, expect, it } from "vitest";

import { codeQuestions } from "../../../src/content/code-questions";
import { slides } from "../../../src/content/laptop-slides";
import { phoneApps, phoneTexts } from "../../../src/content/phone-apps";
import { projects, skills } from "../../../src/content/projects";
import { messages } from "../../../src/content/site";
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
    expect(trOnly).toContain("Hakkımda");
    expect(enOnly).toContain("About me");
    expect(trOnly).toContain("C# ve .NET");
    expect(enOnly).toContain("C# and .NET");
    expect(trOnly).toContain("Getir götür robotu");
    expect(enOnly).toContain("Fetching robot");
    expect(trOnly).toContain("Nasıl çalışır?");
    expect(enOnly).toContain("How does it work?");
    expect(trOnly).not.toContain("TanıKode");
    expect(enOnly).not.toContain("TanıKode");
  });
});
