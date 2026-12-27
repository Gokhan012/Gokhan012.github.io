// Shared by every track. Only the conductor changes this file.

export type Language = "tr" | "en";

/** The same text in both languages. */
export type Localized = Record<Language, string>;

export type ProjectId =
  | "tanikode"
  | "crewup"
  | "robot"
  | "fiksera"
  | "kutu"
  | "turnike"
  | "smart"
  | "hoparlor";

export type ProjectTag = "mobil" | "masa" | "web" | "donanim" | "ai";

/** One project. The page, the quick view and later the project pages are all fed by this. */
export interface Project {
  id: ProjectId;
  name: Localized;
  tags: readonly ProjectTag[];
  /** Shows the "in progress" badge. */
  inProgress?: boolean;
  description: Localized;
  points: readonly Localized[];
  /** Tools as one line, written exactly as in legacy. */
  tools: Localized;
  link?: { href: string; label: Localized };
  /** The shorter texts of the quick view. */
  quick: { description: Localized; tools: Localized };
}

export interface Skill {
  name: Localized;
  projects: readonly ProjectId[];
}
