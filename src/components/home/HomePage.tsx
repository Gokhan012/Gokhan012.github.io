import { useEffect } from "react";
import type { LinkDescriptor, MetaDescriptor } from "react-router";

import { homePath, SITE_ADDRESS } from "../../content/projects/pages";
import { messages } from "../../content/site";
import type { Language } from "../../content/types";
import { useSite } from "../../shell/site";
import { SiteProvider } from "../../shell/SiteProvider";
import { Header } from "../header/Header";
import { Portfolio } from "../portfolio/Portfolio";
import { QuickView } from "../quick-view/QuickView";
import { FirstScreen } from "../stage/FirstScreen";

// The scene writes with these fonts too. Measured on a slow line (tests/speed/measure.ts) it is there over a second
// earlier with them in front; the text itself is painted at the same time with or without.
export const homeLinks = (): LinkDescriptor[] =>
  ["saira-latin", "saira-turkish", "saira-condensed-700-latin"].map((name) => ({
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: `/fonts/${name}.woff2`,
    crossOrigin: "anonymous",
  }));

export function homeMeta(language: Language): MetaDescriptor[] {
  const { title, description } = messages[language].shell;
  const address = (to: Language) => SITE_ADDRESS + homePath(to);
  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: "#0d1c19" },
    { tagName: "link", rel: "canonical", href: address(language) },
    { tagName: "link", rel: "alternate", hrefLang: "tr", href: address("tr") },
    { tagName: "link", rel: "alternate", hrefLang: "en", href: address("en") },
    { tagName: "link", rel: "alternate", hrefLang: "x-default", href: address("tr") },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: address(language) },
    { property: "og:image", content: `${SITE_ADDRESS}/images/kapak.jpg` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:locale", content: language === "tr" ? "tr_TR" : "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

/** The language changes without a navigation, so the title and the addresses in the head have to follow by themselves. */
function HeadFollowsLanguage() {
  const { language } = useSite();
  useEffect(() => {
    for (const entry of homeMeta(language)) {
      if ("title" in entry) document.title = String(entry.title);
      else if ("property" in entry || "name" in entry) {
        const key = "property" in entry ? "property" : "name";
        document.head
          .querySelector(`meta[${key}="${String((entry as Record<string, unknown>)[key])}"]`)
          ?.setAttribute("content", String((entry as Record<string, unknown>).content));
      } else if ("rel" in entry && entry.rel === "canonical")
        document.head.querySelector('link[rel="canonical"]')?.setAttribute("href", String(entry.href));
    }
  }, [language]);
  return null;
}

/** The home page. Its two addresses show the same page; the button for the language changes it in place. */
export function HomePage({ language }: { language: Language }) {
  return (
    <SiteProvider homeLanguage={language}>
      <HeadFollowsLanguage />
      <Header />
      <FirstScreen />
      <Portfolio />
      <QuickView />
    </SiteProvider>
  );
}
