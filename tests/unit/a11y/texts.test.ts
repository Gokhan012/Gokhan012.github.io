import { describe, expect, it } from "vitest";

import { messages } from "../../../src/content/site";
import { collectExclusiveStrings } from "./texts";

describe("collectExclusiveStrings", () => {
  it("keeps differing strings and omits shared brand or identical strings", () => {
    const { trOnly, enOnly } = collectExclusiveStrings(
      { brand: "TanıKode", heading: "Hakkımda", nested: ["Projeler", "Python"] },
      { brand: "TanıKode", heading: "About me", nested: ["Projects", "Python"] },
    );
    expect(trOnly).toEqual(["Hakkımda", "Projeler"]);
    expect(enOnly).toEqual(["About me", "Projects"]);
  });

  it("extracts exclusive Turkish and English strings from site messages", () => {
    const { trOnly, enOnly } = collectExclusiveStrings(messages.tr, messages.en);
    expect(trOnly).toContain("Hakkımda");
    expect(enOnly).toContain("About me");
    expect(trOnly).not.toContain("TanıKode");
    expect(enOnly).not.toContain("TanıKode");
  });
});
