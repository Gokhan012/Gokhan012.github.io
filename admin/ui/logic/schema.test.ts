import { describe, expect, it } from "vitest";

import { MOCK_SCHEMA } from "../mock/data.ts";
import { createEmptyValue, schemaToField, type JsonSchema } from "./schema.ts";

describe("schemaToField and createEmptyValue", () => {
  it("converts every schema field kind (localized, string, multiline, number, boolean, enum, array, object)", () => {
    const allKinds: JsonSchema = {
      type: "object",
      title: "Örnek",
      required: ["name", "count", "active", "kind", "tags"],
      properties: {
        name: { type: "object", title: "Ad", localized: true, maxLength: 50, properties: { tr: { type: "string" }, en: { type: "string" } } },
        note: { type: "string", title: "Not", multiline: true, optional: true },
        count: { type: "integer", title: "Sayı" },
        active: { type: "boolean", title: "Etkin" },
        kind: { type: "string", title: "Tür", enum: ["a", "b"] },
        tags: { type: "array", title: "Etiketler", minItems: 1, maxItems: 5, items: { type: "string", title: "Etiket" } },
      },
    };
    const field = schemaToField(allKinds, "Fallback");
    expect(field.kind).toBe("object");
    expect(field.properties?.name?.kind).toBe("localized");
    expect(field.properties?.name?.maxLength).toBe(50);
    expect(field.properties?.name?.optional).toBe(false);
    expect(field.properties?.note?.kind).toBe("string");
    expect(field.properties?.note?.multiline).toBe(true);
    expect(field.properties?.note?.optional).toBe(true);
    expect(field.properties?.count?.kind).toBe("number");
    expect(field.properties?.active?.kind).toBe("boolean");
    expect(field.properties?.kind?.kind).toBe("enum");
    expect(field.properties?.kind?.options).toEqual(["a", "b"]);
    expect(field.properties?.tags?.kind).toBe("array");
    expect(field.properties?.tags?.minItems).toBe(1);
    expect(field.properties?.tags?.maxItems).toBe(5);
  });

  it("handles real site.sections fixed length and experience schema", () => {
    const sectionsSchema = MOCK_SCHEMA.site.properties?.sections;
    expect(sectionsSchema).toBeDefined();
    if (!sectionsSchema) return;
    const sectionsField = schemaToField(sectionsSchema, "Bölümler");
    expect(sectionsField.minItems).toBe(5);
    expect(sectionsField.maxItems).toBe(5);

    const expField = schemaToField(MOCK_SCHEMA.experience, "Deneyim");
    expect(expField.item?.properties?.text?.multiline).toBe(true);
  });

  it("creates valid empty default items with UUID-based id", () => {
    const expField = schemaToField(MOCK_SCHEMA.experience, "Deneyim");
    expect(expField.item).toBeDefined();
    if (!expField.item) return;
    const blank = createEmptyValue(expField.item, "deneyim") as Record<string, unknown>;
    expect(String(blank.id)).toMatch(/^deneyim-[a-z0-9]{8}$/);
    expect(blank.title).toEqual({ tr: "", en: "" });
    expect(blank.text).toEqual({ tr: "", en: "" });
  });
});
