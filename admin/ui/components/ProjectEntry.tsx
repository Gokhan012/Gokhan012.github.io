import { knownProjects } from "../../../content-check/known-projects.ts";
import { isLocalizedValue, isRecord, type PathSegment } from "../logic/content.ts";
import { slugifyTurkish, type JsonSchema } from "../logic/schema.ts";
import { SchemaForm, type SchemaFormProps } from "./SchemaForm.tsx";

const FIRST = ["visible", "name", "slug", "description", "role", "team", "start", "end"];

/** All fields of one project, on the site or as a draft. The address follows the name until somebody writes another. */
export function ProjectEntry(props: SchemaFormProps) {
  const { schema, rootPath, value, onChange } = props;
  const entry = isRecord(value) ? value : {};
  const all = schema.properties ?? {};
  const order = [...FIRST, ...Object.keys(all).filter((key) => !FIRST.includes(key))];
  const sorted: JsonSchema = {
    ...schema,
    properties: Object.fromEntries(order.flatMap((key) => (all[key] ? [[key, all[key]]] : []))),
  };
  const canHaveSlide = knownProjects.some((id) => id === entry.id);

  const change = (path: readonly PathSegment[], next: unknown) => {
    const isName = path.length === rootPath.length + 1 && path[path.length - 1] === "name";
    if (!isName || !isLocalizedValue(next)) {
      onChange(path, next);
      return;
    }
    const name = isLocalizedValue(entry.name) ? entry.name : { tr: "", en: "" };
    const slug = isLocalizedValue(entry.slug) ? { ...entry.slug } : { tr: "", en: "" };
    for (const lang of ["tr", "en"] as const) {
      if (slug[lang] === slugifyTurkish(name[lang] || name.tr)) slug[lang] = slugifyTurkish(next[lang] || next.tr);
    }
    onChange(rootPath, { ...entry, name: next, slug });
  };

  // An entry of its own keeps its fields when another one is shown: the key belongs to the project.
  return (
    <SchemaForm
      key={String(entry.id)}
      {...props}
      schema={sorted}
      onChange={change}
      without={canHaveSlide ? [] : ["slide"]}
    />
  );
}
