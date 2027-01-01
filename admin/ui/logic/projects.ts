import type { Content } from "../../api.ts";
import { getAtPath, isRecord, setAtPath, type PathSegment } from "./content.ts";

const ORDERS = ["quickOrder", "skillOrder", "slideOrder"] as const;

/** Every list that names projects by their id. */
function listsWithProjects(content: Content): PathSegment[][] {
  const skills = Array.isArray(content.skills) ? content.skills : [];
  return [...ORDERS.map((key) => ["site", key]), ...skills.map((_, i) => ["skills", i, "projects"])];
}

/** Deletes a project together with every mention of it, so no list points to nothing. */
export function removeProject(content: Content, index: number): Content {
  const projects = Array.isArray(content.projects) ? (content.projects as unknown[]) : [];
  const gone = projects[index];
  const id = isRecord(gone) ? gone.id : undefined;
  let next = setAtPath(
    content,
    ["projects"],
    projects.filter((_, i) => i !== index),
  );
  for (const path of listsWithProjects(content)) {
    const list = getAtPath(content, path);
    if (Array.isArray(list) && list.includes(id)) next = setAtPath(next, path, list.filter((entry) => entry !== id));
  }
  return next;
}

/** Puts it back where it was. Lists that were changed since then keep their change and get it at the end. */
export function restoreProject(before: Content, after: Content, now: Content, index: number): Content {
  const gone = (before.projects as unknown[])[index];
  const projects = [...(now.projects as unknown[])];
  projects.splice(Math.min(index, projects.length), 0, gone);
  let next = setAtPath(now, ["projects"], projects);
  for (const path of listsWithProjects(before)) {
    const [was, without, current] = [before, after, now].map((content) => getAtPath(content, path));
    if (was === without || !Array.isArray(current) || !isRecord(gone)) continue;
    next = setAtPath(next, path, current === without ? was : [...(current as unknown[]), gone.id]);
  }
  return next;
}

/** Adds a draft to a copy of the content, for the preview only. */
export function withDraft(content: Content, list: string, entry: unknown): Content {
  const path = draftListPath(list);
  const current = getAtPath(content, path);
  const shown = isRecord(entry) && "visible" in entry ? { ...entry, visible: true } : entry;
  return setAtPath(content, path, [...(Array.isArray(current) ? (current as unknown[]) : []), shown]);
}

export function draftListPath(list: string): PathSegment[] {
  return list === "certificates" ? ["site", "profile", "certificates"] : [list];
}
