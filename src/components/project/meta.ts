import type { MetaDescriptor } from "react-router";

import { findProject, projectPath, sharePicture, SITE_ADDRESS } from "../../content/projects/pages";
import { messages } from "../../content/site";
import type { Language } from "../../content/types";

/** Title, description and share picture of a project page. */
export function projectMeta(slug: string | undefined, language: Language): MetaDescriptor[] {
  const project = findProject(slug, language);
  if (!project) return [];
  const title = `${project.name[language]} | ${messages[language].shell.title}`;
  const description = project.quick.description[language];
  const address = (to: Language) => SITE_ADDRESS + projectPath(project.id, to);
  const picture = sharePicture(project.id);
  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: "#0d1c19" },
    { tagName: "link", rel: "canonical", href: address(language) },
    { tagName: "link", rel: "alternate", hrefLang: "tr", href: address("tr") },
    { tagName: "link", rel: "alternate", hrefLang: "en", href: address("en") },
    { property: "og:type", content: "article" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: address(language) },
    { property: "og:image", content: SITE_ADDRESS + picture.path },
    { property: "og:image:width", content: String(picture.width) },
    { property: "og:image:height", content: String(picture.height) },
    { property: "og:locale", content: language === "tr" ? "tr_TR" : "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}
