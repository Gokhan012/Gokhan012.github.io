import { describe, expect, it } from "vitest";

import { MOCK_SCHEMA } from "../mock/data.ts";
import { isRecord } from "./content.ts";
import { emptyEntry, schemaToField, slugifyTurkish, type JsonSchema } from "./schema.ts";

/** Validates a value against a JSON schema structurally (allowing empty strings for texts not yet filled in). */
function assertMatchesSchemaShape(value: unknown, schema: JsonSchema, path = "root") {
  const type = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;
  if (type === "string") {
    expect(typeof value, path).toBe("string");
    return;
  }
  if (type === "boolean") {
    expect(typeof value, path).toBe("boolean");
    return;
  }
  if (type === "integer" || type === "number") {
    expect(typeof value, path).toBe("number");
    return;
  }
  if (type === "array") {
    expect(Array.isArray(value), path).toBe(true);
    return;
  }
  if (type === "object" && schema.properties) {
    expect(isRecord(value), path).toBe(true);
    if (!isRecord(value)) return;
    for (const reqKey of schema.required ?? []) {
      expect(reqKey in value, `${path}.${reqKey} missing`).toBe(true);
    }
    for (const [k, v] of Object.entries(value)) {
      const sub = schema.properties[k];
      expect(sub, `${path}.${k} unexpected key`).toBeDefined();
      if (sub) assertMatchesSchemaShape(v, sub, `${path}.${k}`);
    }
  }
}

describe("schemaToField, emptyEntry, and slugifyTurkish", () => {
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

  it("handles real site.sections fixed length and experience.ongoing", () => {
    const sectionsSchema = MOCK_SCHEMA.site.properties?.sections;
    expect(sectionsSchema).toBeDefined();
    if (!sectionsSchema) return;
    const sectionsField = schemaToField(sectionsSchema, "Bölümler");
    expect(sectionsField.minItems).toBe(5);
    expect(sectionsField.maxItems).toBe(5);

    const expField = schemaToField(MOCK_SCHEMA.experience, "Deneyim");
    expect(expField.item?.properties?.text?.multiline).toBe(true);
    expect(expField.item?.properties?.ongoing?.kind).toBe("boolean");
  });

  it("emptyEntry builds a schema-valid entry for EVERY list in the schema (except still-empty texts)", () => {
    const projectItemSchema = MOCK_SCHEMA.projects.items;
    const expItemSchema = MOCK_SCHEMA.experience.items;
    const skillItemSchema = MOCK_SCHEMA.skills.items;
    const langItemSchema = MOCK_SCHEMA.site.properties?.profile?.properties?.languages?.items;
    const certItemSchema = MOCK_SCHEMA.site.properties?.profile?.properties?.certificates?.items;
    const pointItemSchema = projectItemSchema?.properties?.points?.items;
    const linkItemSchema = projectItemSchema?.properties?.links?.items;
    const chapterItemSchema = projectItemSchema?.properties?.chapters?.items;
    const shotItemSchema = projectItemSchema?.properties?.screenshots?.items;

    const listSchemas: [string, JsonSchema | undefined][] = [
      ["projects", projectItemSchema],
      ["experience", expItemSchema],
      ["skills", skillItemSchema],
      ["languages", langItemSchema],
      ["certificates", certItemSchema],
      ["points", pointItemSchema],
      ["links", linkItemSchema],
      ["chapters", chapterItemSchema],
      ["screenshots", shotItemSchema],
    ];

    for (const [label, itemSchema] of listSchemas) {
      expect(itemSchema, `${label} schema exists`).toBeDefined();
      if (!itemSchema) continue;
      const entry = emptyEntry(itemSchema, label) as Record<string, unknown>;
      assertMatchesSchemaShape(entry, itemSchema, label);
      if ("id" in entry) {
        expect(String(entry.id), `${label}.id matches schema regex`).toMatch(/^[a-z][a-z0-9-]*$/);
      }
    }

    // Specific checks on new project: has tags, tools, quick, inProgress, visible=true, and NO optional slide!
    expect(projectItemSchema).toBeDefined();
    if (!projectItemSchema) return;
    const proj = emptyEntry(projectItemSchema, "proje") as Record<string, unknown>;
    expect(proj.visible).toBe(true);
    expect(proj.inProgress).toBe(false);
    expect(proj.tags).toEqual([]);
    expect(proj.tools).toEqual({ tr: "", en: "" });
    expect(proj.quick).toEqual({ description: { tr: "", en: "" }, tools: { tr: "", en: "" } });
    expect("slide" in proj).toBe(false);

    // Experience defaults ongoing to false
    expect(expItemSchema).toBeDefined();
    if (!expItemSchema) return;
    const exp = emptyEntry(expItemSchema, "deneyim") as Record<string, unknown>;
    expect(exp.ongoing).toBe(false);
  });

  it("suggests clean URL slugs from Turkish project names", () => {
    expect(slugifyTurkish("TanıKode")).toBe("tanikode");
    expect(slugifyTurkish("Örnek Çalışma — Şehir & Işık")).toBe("ornek-calisma-sehir-isik");
    expect(slugifyTurkish("  Gökhan'ın Akıllı Kutusu 2  ")).toBe("gokhan-in-akilli-kutusu-2");
  });
});
