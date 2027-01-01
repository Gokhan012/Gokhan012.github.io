export interface JsonSchema {
  type?: string | readonly string[];
  title?: string;
  description?: string;
  multiline?: boolean;
  maxLength?: number;
  minLength?: number;
  enum?: readonly string[];
  optional?: boolean;
  properties?: Record<string, JsonSchema>;
  required?: readonly string[];
  items?: JsonSchema;
  additionalProperties?: JsonSchema | boolean;
  default?: unknown;
}

export type FieldKind = "localized" | "string" | "number" | "boolean" | "enum" | "array" | "object";

export interface FieldDescriptor {
  kind: FieldKind;
  title: string;
  description?: string | undefined;
  multiline?: boolean | undefined;
  maxLength?: number | undefined;
  options?: readonly string[] | undefined;
  optional: boolean;
  properties?: Record<string, FieldDescriptor> | undefined;
  item?: FieldDescriptor | undefined;
}

export function isLocalizedSchema(schema: JsonSchema): boolean {
  if (schema.type !== "object" || !schema.properties) return false;
  const keys = Object.keys(schema.properties);
  return (
    keys.length === 2 &&
    schema.properties.tr?.type === "string" &&
    schema.properties.en?.type === "string"
  );
}

/** Converts a JSON schema node from `State.schema` into a UI field descriptor. */
export function schemaToField(schema: JsonSchema, fallbackTitle: string, isRequired = true): FieldDescriptor {
  const title = schema.title ?? fallbackTitle;
  const optional = schema.optional ?? !isRequired;
  const primaryType = Array.isArray(schema.type) ? schema.type.find((t) => t !== "null") : schema.type;

  if (isLocalizedSchema(schema)) {
    const trSchema = schema.properties?.tr;
    return {
      kind: "localized",
      title,
      description: schema.description,
      multiline: schema.multiline ?? trSchema?.multiline,
      maxLength: schema.maxLength ?? trSchema?.maxLength,
      optional,
    };
  }

  if (schema.enum && schema.enum.length > 0) {
    return {
      kind: "enum",
      title,
      description: schema.description,
      options: schema.enum,
      optional,
    };
  }

  if (primaryType === "boolean") {
    return { kind: "boolean", title, description: schema.description, optional };
  }

  if (primaryType === "number" || primaryType === "integer") {
    return { kind: "number", title, description: schema.description, optional };
  }

  if (primaryType === "array") {
    return {
      kind: "array",
      title,
      description: schema.description,
      optional,
      item: schema.items ? schemaToField(schema.items, "Öğe", true) : undefined,
    };
  }

  if (primaryType === "object" && schema.properties) {
    const reqSet = new Set(schema.required ?? []);
    const properties: Record<string, FieldDescriptor> = {};
    for (const [k, propSchema] of Object.entries(schema.properties)) {
      properties[k] = schemaToField(propSchema, k, reqSet.has(k));
    }
    return { kind: "object", title, description: schema.description, optional, properties };
  }

  return {
    kind: "string",
    title,
    description: schema.description,
    multiline: schema.multiline,
    maxLength: schema.maxLength,
    optional,
  };
}

/** Creates an empty default value for a new item from a `FieldDescriptor`. */
export function createEmptyValue(field: FieldDescriptor, idSeed = Date.now()): unknown {
  if (field.kind === "localized") return { tr: "", en: "" };
  if (field.kind === "boolean") return true;
  if (field.kind === "number") return 0;
  if (field.kind === "enum") return field.options?.[0] ?? "";
  if (field.kind === "array") return [];
  if (field.kind === "object" && field.properties) {
    const out: Record<string, unknown> = {};
    for (const [k, sub] of Object.entries(field.properties)) {
      out[k] = k === "id" ? `yeni-${String(idSeed)}` : createEmptyValue(sub, idSeed);
    }
    return out;
  }
  return "";
}
