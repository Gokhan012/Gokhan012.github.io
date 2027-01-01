import type { publish } from "../src/content/project-data.ts";

const SITE = "https://gokhan012.github.io";
type Published = Pick<ReturnType<typeof publish>, "projects" | "slugs">;

/** Every page in both languages, each with the address of the other one. */
export function sitemap({ projects, slugs }: Published) {
  const pages = [
    { tr: "/", en: "/en/" },
    ...projects.map(({ id }) => ({ tr: `/projeler/${slugs[id]?.tr}/`, en: `/en/projects/${slugs[id]?.en}/` })),
  ];
  const entries = pages.flatMap(({ tr, en }) =>
    [tr, en].map(
      (path) => `  <url>
    <loc>${SITE}${path}</loc>
    <xhtml:link rel="alternate" hreflang="tr" href="${SITE}${tr}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE}${en}"/>
  </url>`,
    ),
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`;
}
