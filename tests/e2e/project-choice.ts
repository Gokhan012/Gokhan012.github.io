import { projects } from "../../src/content/published";

const withDemos = projects.filter((p) => p.id === "kutu" || p.id === "fiksera");

/** Two projects whose pages are looked at closely: those with the most controls, as long as they are on the site. */
export const pagesToCheck = [...withDemos, ...projects.filter((p) => !withDemos.includes(p))].slice(0, 2);
