import { projects, quickOrder } from "../published";
export { projects, skills, skillProjectOrder, links, chapters } from "../published";

export const projectsById = Object.fromEntries(projects.map((p) => [p.id, p]));
export const quickViewProjects = quickOrder.flatMap((id) => projectsById[id] ?? []);
