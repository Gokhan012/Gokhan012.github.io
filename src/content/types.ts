import type { Content, knownProjects } from "../../content-check/schema";
export type { Content };
export type Localized = Content["site"]["home"]["title"];
export type Language = keyof Localized;
export type ProjectData = Content["projects"][number];
export type ProjectId = ProjectData["id"];
export type SlideId = (typeof knownProjects)[number];
export type ProjectTag = ProjectData["tags"][number];
export type Skill = Omit<Content["skills"][number], "id">;
export type Project = Pick<ProjectData, "id" | "name" | "tags" | "description" | "tools" | "quick"> &
  Partial<Pick<ProjectData, "role" | "team" | "start" | "end" | "screenshots" | "video">> & {
    inProgress?: boolean;
    points: Localized[];
    link?: Omit<ProjectData["links"][number], "id">;
  };
