import { describe, expect, it } from "vitest";

import { MOCK_SCHEMA } from "../mock/data.ts";
import { createEmptyValue, schemaToField } from "./schema.ts";

describe("schemaToField and createEmptyValue", () => {
  it("recognizes bilingual localized objects, multiline, limits, enums, booleans, and arrays", () => {
    const expField = schemaToField(MOCK_SCHEMA.experience, "Deneyim");
    expect(expField.kind).toBe("array");
    expect(expField.item?.kind).toBe("object");
    expect(expField.item?.properties?.visible?.kind).toBe("boolean");
    expect(expField.item?.properties?.title?.kind).toBe("localized");
    expect(expField.item?.properties?.title?.maxLength).toBe(90);
    expect(expField.item?.properties?.text?.multiline).toBe(true);

    const sectionsSchema = MOCK_SCHEMA.site.properties?.sections;
    expect(sectionsSchema).toBeDefined();
    if (!sectionsSchema) return;
    const sectionsField = schemaToField(sectionsSchema, "Bölümler");
    expect(sectionsField.item?.properties?.id?.kind).toBe("enum");
    expect(sectionsField.item?.properties?.id?.options).toContain("projeler");
  });

  it("creates valid empty default items from a schema", () => {
    const expField = schemaToField(MOCK_SCHEMA.experience, "Deneyim");
    expect(expField.item).toBeDefined();
    if (!expField.item) return;
    const blank = createEmptyValue(expField.item, 123) as Record<string, unknown>;
    expect(blank.id).toBe("yeni-123");
    expect(blank.visible).toBe(true);
    expect(blank.title).toEqual({ tr: "", en: "" });
    expect(blank.text).toEqual({ tr: "", en: "" });
  });
});
