import site from "./data/site.json" with { type: "json" };
import texts from "./data/texts.json" with { type: "json" };
import projects from "./data/projects.json" with { type: "json" };
import experience from "./data/experience.json" with { type: "json" };
import skills from "./data/skills.json" with { type: "json" };
import phone from "./data/phone.json" with { type: "json" };
import laptop from "./data/laptop.json" with { type: "json" };
import labels from "./data/labels.json" with { type: "json" };
import questions from "./data/questions.json" with { type: "json" };
import type { Content } from "./types";

// The build checks these JSON imports before projecting the public content.
export const data = {
  site,
  texts,
  projects,
  experience,
  skills,
  phone,
  laptop,
  labels,
  questions,
} as unknown as Content;
