import type { Project, ProjectId, Skill } from "../types";
import { crewup } from "./crewup";
import { fiksera } from "./fiksera";
import { hoparlor } from "./hoparlor";
import { kutu } from "./kutu";
import { robot } from "./robot";
import { smart } from "./smart";
import { tanikode } from "./tanikode";
import { turnike } from "./turnike";

/** Order of projects in the main portfolio section. */
export const projects: readonly Project[] = [
  tanikode,
  crewup,
  robot,
  fiksera,
  kutu,
  turnike,
  smart,
  hoparlor,
];

/** Order of projects in the quick view dialog. */
export const quickViewProjects: readonly Project[] = [
  tanikode,
  fiksera,
  crewup,
  robot,
  kutu,
  turnike,
  smart,
  hoparlor,
];

/** Order of project links in the skills section. */
export const skillProjectOrder: readonly ProjectId[] = [
  "kutu",
  "turnike",
  "crewup",
  "robot",
  "hoparlor",
  "tanikode",
  "fiksera",
  "smart",
];

export const projectsById: Readonly<Record<ProjectId, Project>> = {
  tanikode,
  crewup,
  robot,
  fiksera,
  kutu,
  turnike,
  smart,
  hoparlor,
};

export const skills: readonly Skill[] = [
  { name: { tr: "C# ve .NET", en: "C# and .NET" }, projects: ["kutu", "tanikode", "fiksera", "smart"] },
  { name: { tr: "Flutter", en: "Flutter" }, projects: ["crewup"] },
  { name: { tr: "Python", en: "Python" }, projects: ["turnike"] },
  { name: { tr: "React", en: "React" }, projects: ["fiksera"] },
  { name: { tr: "Arduino ve ESP32", en: "Arduino and ESP32" }, projects: ["kutu", "robot"] },
  { name: { tr: "Yapay zekâ", en: "AI" }, projects: ["turnike", "crewup", "robot", "tanikode"] },
  { name: { tr: "3B tasarım", en: "3D design" }, projects: ["robot", "hoparlor"] },
];
