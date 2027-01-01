import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { correct, corrections } from "../baseline/corrections";

describe("corrections of the reference pictures", () => {
  it("all find their place in legacy/", () => {
    for (const file of new Set(corrections.map((entry) => entry.file))) {
      const original = readFileSync(`legacy/${file}`, "utf8");
      expect(correct(file, original)).not.toBe(original);
    }
  });
  it("leave other files alone and report a text that is gone", () => {
    expect(correct("ses.js", "abc")).toBe("abc");
    expect(() => correct("phone.js", "abc")).toThrow(/exactly once/);
  });
});
