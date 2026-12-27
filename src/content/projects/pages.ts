import { projects } from ".";
import type { Language, Project, ProjectId } from "../types";

export const SITE_ADDRESS = "https://gokhan012.github.io";

/** Last part of each project page's address. */
const slugs: Record<ProjectId, Record<Language, string>> = {
  tanikode: { tr: "tanikode", en: "tanikode" },
  crewup: { tr: "crewup", en: "crewup" },
  robot: { tr: "getir-gotur-robotu", en: "fetching-robot" },
  fiksera: { tr: "fiksera", en: "fiksera" },
  kutu: { tr: "kutu", en: "kutu" },
  turnike: { tr: "yuz-taniyan-turnike", en: "face-recognition-turnstile" },
  smart: { tr: "smartcapture", en: "smartcapture" },
  hoparlor: { tr: "ekranli-hoparlor", en: "speaker-with-a-screen" },
};

const FOLDER: Record<Language, string> = { tr: "/projeler", en: "/en/projects" };

/** Address of a project's page. It ends with a slash because GitHub Pages serves a folder there. */
export const projectPath = (id: ProjectId, language: Language) => `${FOLDER[language]}/${slugs[id][language]}/`;

export const findProject = (slug: string | undefined, language: Language): Project | undefined =>
  projects.find(({ id }) => slugs[id][language] === slug);

export const allProjectPaths = () =>
  (["tr", "en"] as const).flatMap((language) => projects.map(({ id }) => projectPath(id, language)));

/** Pictures for shared links. Projects without a picture of their own use the one of the site. */
const pictures: Partial<Record<ProjectId, { path: string; width: number; height: number }>> = {
  hoparlor: { path: "/images/hoparlor.jpg", width: 1000, height: 640 },
};
const SITE_PICTURE = { path: "/images/kapak.jpg", width: 1200, height: 630 };

export const sharePicture = (id: ProjectId) => pictures[id] ?? SITE_PICTURE;
