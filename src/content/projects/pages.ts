import { projects } from ".";
import { slugs } from "../published";
import type { Language, Project, ProjectId } from "../types";

export const SITE_ADDRESS = "https://gokhan012.github.io";

/** The home page has an address in each language too. */
export const homePath = (language: Language) => (language === "en" ? "/en/" : "/");

const FOLDER: Record<Language, string> = { tr: "/projeler", en: "/en/projects" };

/** Address of a project's page. It ends with a slash because GitHub Pages serves a folder there. */
export const projectPath = (id: ProjectId, language: Language) => `${FOLDER[language]}/${slugs[id]?.[language]}/`;

export const findProject = (slug: string | undefined, language: Language): Project | undefined =>
  projects.find(({ id }) => slugs[id]?.[language] === slug);

export const allProjectPaths = () =>
  (["tr", "en"] as const).flatMap((language) => projects.map(({ id }) => projectPath(id, language)));

/** Pictures for shared links. Projects without a picture of their own use the one of the site. */
const pictures: Partial<Record<ProjectId, { path: string; width: number; height: number }>> = {
  hoparlor: { path: "/images/hoparlor.jpg", width: 1000, height: 640 },
};
const SITE_PICTURE = { path: "/images/kapak.jpg", width: 1200, height: 630 };

export const sharePicture = (id: ProjectId) => Object.hasOwn(pictures,id) ? pictures[id] ?? SITE_PICTURE : SITE_PICTURE;
